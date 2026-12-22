FROM node:24-alpine
WORKDIR /app
COPY public ./public
COPY server.mjs .
RUN mkdir storage && chown node:node storage
USER node
EXPOSE 3000
CMD ["node","server.mjs"]
