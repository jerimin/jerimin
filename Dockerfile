# Optional production image — an alternative to serving content from a ConfigMap.
# Build and push to your registry, then set that image in k8s/20-deployment.yaml
# and drop the `content` ConfigMap volume/mount.
#
#   docker build -t <your-registry>/ific-bank-web:1.0 .
#   docker push  <your-registry>/ific-bank-web:1.0
#
# Uses the unprivileged nginx image (uid 101, listens on 8080) to match the
# securityContext in the Deployment (non-root, read-only root filesystem).
FROM nginxinc/nginx-unprivileged:1.27-alpine

# Custom server config (same as the ConfigMap version).
COPY k8s/nginx.conf /etc/nginx/nginx.conf

# Static site.
COPY index.html /usr/share/nginx/html/index.html
COPY css/       /usr/share/nginx/html/css/
COPY js/        /usr/share/nginx/html/js/

EXPOSE 8080
