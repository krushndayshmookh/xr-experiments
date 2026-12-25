# xr-experiments: two Vite apps served under /drawing-tool/ and /pokemon-xr-viewer/,
# with a small index page at /.
FROM node:22-alpine AS drawing-tool
WORKDIR /app
# aframe pulls one dependency from GitHub with an ssh URL. Fetch it over https instead.
RUN apk add --no-cache git && git config --global url."https://github.com/".insteadOf "ssh://git@github.com/"
COPY drawing-tool/package.json drawing-tool/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY drawing-tool/ ./
RUN npx vite build --base=/drawing-tool/

FROM node:22-alpine AS pokemon-xr-viewer
WORKDIR /app
# aframe pulls one dependency from GitHub with an ssh URL. Fetch it over https instead.
RUN apk add --no-cache git && git config --global url."https://github.com/".insteadOf "ssh://git@github.com/"
COPY pokemon-xr-viewer/package.json pokemon-xr-viewer/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY pokemon-xr-viewer/ ./
RUN npx vite build --base=/pokemon-xr-viewer/

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
COPY --from=drawing-tool /app/dist/ /usr/share/nginx/html/drawing-tool/
COPY --from=pokemon-xr-viewer /app/dist/ /usr/share/nginx/html/pokemon-xr-viewer/
EXPOSE 8080
