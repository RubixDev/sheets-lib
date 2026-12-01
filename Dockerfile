##### MuseSounds #####
FROM debian:stable-slim AS muse-sounds
RUN apt-get update && apt-get install -y wget
RUN wget 'https://muse-cdn.com/Muse_Sounds_Manager_x64.deb'
RUN apt-get install -y ./Muse_Sounds_Manager_x64.deb libicu-dev
# only Muse Keys by default
ARG MUSE_SOUND_GUIDS='d6353666-c534-4c48-833e-c86f0926656f'
RUN muse-sounds-manager --headless --install-musesounds="$MUSE_SOUND_GUIDS"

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

##### App #####
FROM debian:stable-slim
# Dependencies
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ca-certificates \
        wget \
        libgl1-mesa-dev \
        pipewire \
        libjack-jackd2-0 \
        libnss3 \
        fontconfig \
        libcom-err2 \
        xvfb && \
    rm -rf /var/lib/apt/lists/*

# MuseScore Studio
ARG MSCORE_VERSION=4.7.7
ARG MSCORE_BUILD=261109195
RUN wget "https://github.com/musescore/MuseScore/releases/download/v$MSCORE_VERSION/MuseScore-Studio-$MSCORE_VERSION.$MSCORE_BUILD-x86_64.AppImage" -O mscore
RUN chmod +x mscore

# MuseSounds
COPY --from=muse-sounds [ "/root/Muse Sounds", "/root/Muse Sounds" ]

# Google Fonts
COPY --from=fonts /usr/share/fonts/google /usr/share/fonts/google
RUN fc-cache -fv

# Entrypoint
RUN cat > /entrypoint.sh <<'EOF'
#!/bin/sh
Xvfb :99 -screen 0 1920x1080x24 &
export DISPLAY=:99
exec "$@"
EOF
RUN chmod +x /entrypoint.sh

ENTRYPOINT [ "/entrypoint.sh" ]
CMD [ "/bin/bash" ]
