# Sheets Lib

Personal web-based MuseScore sheet music library.

Takes MuseScore files stored in a (private) git repository and adds a nice, convenient interface on top.

## Features

- Live playback of scores
- Live MIDI visualizer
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
    image: ghcr.io/rubixdev/sheets-lib:latest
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
and setting the `MUSE_SOUND_GUIDS` build arg to a comma separated list of only the packages
you require.

Here are some common GUIDs:

| **Name**            | **GUID**                               |
|---------------------|----------------------------------------|
| Muse Brass          | `fbd15858-9185-41ed-918b-8e360a698dbe` |
| Muse Choir          | `6a0d49c3-df4b-4f86-ad8f-61c131b7428c` |
| Muse Drumline       | `d2e779d2-3ec9-4337-82c4-f689f7dd9581` |
| Muse Guitars Vol. 1 | `90c55796-5d20-47de-ac4c-62a641b4dbed` |
| Muse Handbells      | `4fe4c30d-53d8-4980-891c-b5c1af2d29f2` |
| Muse Harp           | `3a82bdc5-b4aa-4c02-aca1-1b3d4914154a` |
| Muse Keys           | `d6353666-c534-4c48-833e-c86f0926656f` |
| Muse Music Box      | `b75ca51c-8a44-455a-b378-269049aaf506` |
| Muse Percussion     | `e4a60bd8-4a44-4c5a-ad3a-3bccf48a5f64` |
| Muse Strings        | `0013e17f-55dd-42fb-bba3-110337a64849` |
| Muse Woodwinds      | `f2fbf84c-06da-45c9-be57-f2722d9fd363` |
