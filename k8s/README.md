# IFIC Bank — Kubernetes deployment

Deploys the [IFIC Bank website](../README.md) as a **scalable, internal-only**
workload on a Virtuozzo Hybrid Infrastructure (OpenStack) Kubernetes cluster.

It is designed for a POC on a **3 master / 3 worker** cluster with:

| Layer      | Component               | How it's used here                                        |
|------------|-------------------------|-----------------------------------------------------------|
| CNI        | Cilium                  | Enforces the optional `NetworkPolicy` (internal-only L3/4) |
| LB         | Octavia                 | Backs the ingress-nginx controller Service (internal VIP)  |
| Ingress    | ingress-nginx           | Publishes the site at an internal host                     |
| CSI        | Cinder block + NFS RWX  | Optional StorageClasses + RWX demo (`70-storage.yaml`)     |

The site is **static**, so the default path serves its content from a
**ConfigMap** on stock `nginxinc/nginx-unprivileged` pods — **no container
registry required**. A `Dockerfile` is included if you'd rather bake an image.

## What gets created

| File                        | Object(s)                    | Purpose                                   |
|-----------------------------|------------------------------|-------------------------------------------|
| `00-namespace.yaml`         | Namespace `ific-bank`        | Isolation                                 |
| `10-configmap-content.yaml` | ConfigMap `ific-bank-content`| The website files (generated from source) |
| `11-configmap-nginx.yaml`   | ConfigMap `ific-bank-nginx`  | nginx server config                       |
| `20-deployment.yaml`        | Deployment (3 replicas)      | The web pods (non-root, read-only rootfs) |
| `30-service.yaml`           | Service (ClusterIP)          | Stable in-cluster endpoint                |
| `40-ingress.yaml`           | Ingress (class `nginx`)      | Internal publication                      |
| `50-hpa.yaml`               | HorizontalPodAutoscaler      | Scale 3→12 on CPU/memory                  |
| `51-pdb.yaml`               | PodDisruptionBudget          | Keep ≥2 pods during drains                |
| `60-networkpolicy.yaml`     | 3× NetworkPolicy *(optional)*| Lock ingress to the controller only       |
| `70-storage.yaml`           | StorageClasses + PVC *(opt)* | Exercise Cinder / NFS RWX CSI             |

## Prerequisites

- `kubectl` context pointing at the cluster, with admin on the `ific-bank` namespace.
- ingress-nginx installed with IngressClass **`nginx`**.
- **metrics-server** running (required by the HPA — `kubectl top pods` must work).
- For the optional storage demo: your Cinder and NFS/Manila CSI drivers installed.

## Deploy

```bash
# From the repo root:
kubectl apply -k k8s/

# ...or apply the core files individually, in order:
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/10-configmap-content.yaml
kubectl apply -f k8s/11-configmap-nginx.yaml
kubectl apply -f k8s/20-deployment.yaml
kubectl apply -f k8s/30-service.yaml
kubectl apply -f k8s/40-ingress.yaml
kubectl apply -f k8s/50-hpa.yaml
kubectl apply -f k8s/51-pdb.yaml
```

Watch it come up:

```bash
kubectl -n ific-bank rollout status deploy/ific-bank-web
kubectl -n ific-bank get pods -o wide       # should spread across the 3 workers
kubectl -n ific-bank get ingress
kubectl -n ific-bank get hpa
```

## Reach the site (internal only)

1. Find the ingress controller's load-balancer address (the Octavia VIP):

   ```bash
   kubectl -n ingress-nginx get svc ingress-nginx-controller
   ```

2. Point an **internal** DNS record — or a local `/etc/hosts` entry for testing —
   at that VIP for the host in `40-ingress.yaml` (default `ific-bank.k8s.internal`):

   ```
   <LB-VIP>   ific-bank.k8s.internal
   ```

3. Browse to `http://ific-bank.k8s.internal/`, or test from a pod in-cluster:

   ```bash
   curl -H 'Host: ific-bank.k8s.internal' http://<LB-VIP>/healthz     # -> ok
   ```

### Make the Octavia LB internal

"Published internally only" means the ingress controller's LB should have a
**private** VIP, not a floating IP. That's a property of the *controller's*
Service, not this app. On the ingress-nginx release, set:

```yaml
controller:
  service:
    annotations:
      # Cloud Provider OpenStack — provisions an internal Octavia LB (no floating IP).
      loadbalancer.openstack.org/internal: "true"
    # Optionally pin the VIP to an internal subnet:
    # loadbalancer.openstack.org/subnet-id: "<internal-subnet-uuid>"
```

(Older Cloud Provider OpenStack builds use the annotation
`service.beta.kubernetes.io/openstack-internal-load-balancer: "true"` — check
your version.) Then apply `60-networkpolicy.yaml` so Cilium also blocks any
in-cluster traffic that doesn't come from the ingress controller.

## Test scalability (the point of the POC)

```bash
# Baseline
kubectl -n ific-bank get hpa ific-bank-web

# Generate load from inside the cluster
kubectl -n ific-bank run load --rm -it --image=busybox --restart=Never -- \
  sh -c 'while true; do wget -q -O /dev/null http://ific-bank-web/; done'

# Watch it scale out, then scale back in after load stops
kubectl -n ific-bank get hpa ific-bank-web -w
kubectl -n ific-bank get pods -w
```

You can also scale manually: `kubectl -n ific-bank scale deploy/ific-bank-web --replicas=8`.

## Updating the website content

The content ConfigMap is generated from the real source files. After editing
`index.html`, `css/styles.css` or `js/main.js`:

```bash
./k8s/generate-content-configmap.sh          # regenerate 10-configmap-content.yaml
kubectl apply -f k8s/10-configmap-content.yaml
kubectl -n ific-bank rollout restart deploy/ific-bank-web
```

(Or switch to the kustomize `configMapGenerator` shown in `kustomization.yaml`,
which hashes the ConfigMap name so pods roll automatically.)

## Optional: production image instead of ConfigMap content

```bash
docker build -t <your-registry>/ific-bank-web:1.0 .
docker push  <your-registry>/ific-bank-web:1.0
```

Then in `20-deployment.yaml`: set `image:` to that reference and remove the
`content` volume + its `volumeMount` (the image already contains the site).

## Notes

- **Fonts**: the page pulls Poppins/Inter from Google Fonts. On a locked-down
  internal network with no egress, the browser falls back to system fonts
  (the CSS declares fallbacks) — layout and colours are unaffected. Self-host
  the fonts if you need pixel-identical typography offline.
- **Security posture**: pods run as non-root (uid 101), read-only root
  filesystem, all capabilities dropped, seccomp `RuntimeDefault`.
- **This is an unofficial demo recreation**, not affiliated with IFIC Bank PLC.
