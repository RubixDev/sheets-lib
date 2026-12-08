# Sheets Lib

Personal web-based MuseScore sheet music library.

Takes MuseScore files stored in a (private) git repository and adds a nice, convenient interface on top.

## Features

- Live playback of scores
- High quality audio using MuseSounds
- View metadata and lyrics
- Easily view/download PDFs of full scores and separate parts
- MIDI and audio direct download
- Tagging system using categories
- Flexible filtering of scores

## Docker Image

The docker image includes
- The backend server
- The bundled static frontend files
  - these will also be served by the backend
- A MuseScore Studio installation for running headless conversions
- Official MuseSounds packages used for generated audio:
  - [Muse Keys](https://www.musehub.com/de-de/muse-sounds/muse-keys)
  - [Muse Choir](https://www.musehub.com/de-de/muse-sounds/muse-choir)
  - [Muse Guitars Vol. 1](https://www.musehub.com/de-de/muse-sounds/muse-guitars-vol-1)
  - [Muse Woodwinds](https://www.musehub.com/de-de/muse-sounds/muse-woodwinds)
  - when building the image yourself you can specify the packages to install with the `MUSE_SOUND_GUIDS` build arg
- All Google Fonts provided by the [`ttf-google` AUR package](https://aur.archlinux.org/packages/ttf-google) (full list [here](https://aur.archlinux.org/cgit/aur.git/tree/fonts.txt?h=ttf-google))
- The Git CLI for managing the backing repo

### Usage

Here is an example of how to use this image with Docker Compose:

```yaml
services:
  sheets-lib:
    image: ghcr.io/rubixdev/sheets-lib:main
    environment:
      REPO: git@github.com:<user>/<repo>.git  # SSH url to git repo that contains the actual scores
    ports:
      - 58575:58575  # web server runs on port 58575 in the container
    volumes:
      - data:/app/data  # persist data
      - /home/user/.ssh/id_ed25519:/root/.ssh/id_ed25519:ro  # mount an SSH key for git

volumes:
  data:
```

## MuseSounds Disclaimer

The prebuilt Docker image is 7+ GB big, mainly because of the included MuseSounds packages.
If you only need Muse Keys (or none at all), I highly recommend building the image yourself
and setting the `MUSE_SOUND_GUIDS` build arg to only include the packages you require.
