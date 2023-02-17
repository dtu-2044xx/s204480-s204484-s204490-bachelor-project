# Base image is a lightweight Linux distro
FROM rust:alpine3.17
USER root
RUN apk update
RUN apk add gtk+3.0-dev
RUN apk add webkit2gtk-dev
RUN apk add libayatana-appindicator-dev
RUN apk add librsvg-dev