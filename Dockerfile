# =====================================================================
#  CASA DIFORTI — Diforti Smart Home
#  Immagine multipiattaforma: linux/amd64, linux/arm64 (Raspberry Pi 4/5)
#  by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
# =====================================================================
FROM node:22-alpine AS base

LABEL org.opencontainers.image.title="Diforti Smart Home" \
      org.opencontainers.image.description="Piattaforma domotica professionale Tuya/Shelly con assistente vocale - by Diforti Giuseppe Orzinuovi (BS)" \
      org.opencontainers.image.version="12.0.0" \
      org.opencontainers.image.authors="Diforti Giuseppe <diforti@hotmail.it>" \
      org.opencontainers.image.source="https://github.com/diforti1967-tech/diforti-smart-home"

RUN apk add --no-cache tini curl tzdata && \
    cp /usr/share/zoneinfo/Europe/Rome /etc/localtime && echo "Europe/Rome" > /etc/timezone

ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0 \
    DATA_DIR=/data \
    TZ=Europe/Rome

WORKDIR /app

# dipendenze: nessuna esterna, ma copiamo il manifest per coerenza
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund || true

COPY server ./server
COPY app ./app
COPY downloads ./downloads
COPY docs ./docs

RUN mkdir -p /data && addgroup -S diforti && adduser -S diforti -G diforti && \
    chown -R diforti:diforti /app /data

USER diforti

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/api/health || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server/index.js"]
