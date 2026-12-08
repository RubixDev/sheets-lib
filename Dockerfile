##### Google Fonts #####
FROM archlinux:latest AS fonts
RUN pacman -Syu --noconfirm base-devel git
RUN git clone https://aur.archlinux.org/ttf-google.git
# makepkg requires a non-root user :/
RUN useradd -M builduser && \
    echo 'builduser ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/builduser && \
    chown -R builduser ttf-google
USER builduser
RUN makepkg -si --noconfirm -D ttf-google

##### Build Backend #####
FROM lukemathwalker/cargo-chef:latest-rust-slim AS chef
WORKDIR /app

FROM chef AS planner
COPY . .
RUN cargo chef prepare --recipe-path recipe.json

FROM chef AS builder
COPY --from=planner /app/recipe.json recipe.json
RUN cargo chef cook --release --recipe-path recipe.json
COPY . .
RUN cargo build --release

##### Build Frontend #####
FROM node:26-alpine AS frontend-builder
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend .
RUN npm run build

##### App #####
FROM debian:stable-slim
# Dependencies
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ca-certificates \
        wget \
        git \
        openssh-client \
        libgl1-mesa-dev \
        pipewire \
        libjack-jackd2-0 \
        libnss3 \
        fontconfig \
        libcom-err2 \
        xvfb && \
    rm -rf /var/lib/apt/lists/*

# MuseSounds
RUN wget 'https://muse-cdn.com/Muse_Sounds_Manager_x64.deb'
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ./Muse_Sounds_Manager_x64.deb \
        libicu-dev && \
    rm -rf /var/lib/apt/lists/*
# MuseSampler checks against a hashed machine-id (https://doprz.dev/blog/posts/reverse-engineering-musescore-musesampler-linux/)
RUN echo 1 > /etc/machine-id
# Muse Keys, Choir, Guitar, and Woodwinds in that order
ARG MUSE_SOUND_GUIDS='d6353666-c534-4c48-833e-c86f0926656f,6a0d49c3-df4b-4f86-ad8f-61c131b7428c,90c55796-5d20-47de-ac4c-62a641b4dbed,f2fbf84c-06da-45c9-be57-f2722d9fd363'
RUN muse-sounds-manager --headless --install-musesounds="$MUSE_SOUND_GUIDS"

# MuseScore Studio
ARG MSCORE_VERSION=4.7.7
ARG MSCORE_BUILD=261109195
RUN wget "https://github.com/musescore/MuseScore/releases/download/v$MSCORE_VERSION/MuseScore-Studio-$MSCORE_VERSION.$MSCORE_BUILD-x86_64.AppImage" -O mscore.AppImage
RUN chmod +x mscore.AppImage && \
    /mscore.AppImage --appimage-extract
ENV MSCORE=/squashfs-root/AppRun
ENV LANG=C.UTF-8
ENV LC_ALL=C.UTF-8

# Google Fonts
COPY --from=fonts /usr/share/fonts/google /usr/share/fonts/google
RUN fc-cache -fv

# Backend
WORKDIR /app
COPY --from=builder /app/target/release/sheets-lib /usr/local/bin
EXPOSE 58575
ENV RUST_LOG="sheets_lib=debug,info"

# Frontend
COPY --from=frontend-builder /app/dist/frontend/browser /app/public

# SSH config
RUN mkdir -p /root/.ssh && cat > /root/.ssh/config <<'EOF'
Host github.com
    StrictHostKeyChecking accept-new
EOF

# Entrypoint
RUN cat > /entrypoint.sh <<'EOF'
#!/bin/sh
Xvfb :99 -screen 0 1920x1080x24 &
exec "$@"
EOF
ENV DISPLAY=:99
RUN chmod +x /entrypoint.sh

ENTRYPOINT [ "/entrypoint.sh" ]
CMD [ "/usr/local/bin/sheets-lib" ]
