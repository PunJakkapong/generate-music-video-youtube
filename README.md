# Video Playlist Creator

This script creates a video playlist from a list of audio files and a cover image or video. This is useful for creating a single video file from a music album or a podcast series to upload to platforms like YouTube.

## Prerequisites

- Python 3
- FFmpeg

### FFmpeg Installation

FFmpeg is a free and open-source software project consisting of a large suite of libraries and programs for handling video, audio, and other multimedia files and streams.

**On Debian/Ubuntu:**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

**On macOS (using Homebrew):**
```bash
brew install ffmpeg
```

**On Windows:**
You can download a pre-built binary from the [FFmpeg website](https://ffmpeg.org/download.html).

## Usage

The script takes a cover file (image or video), one or more audio files, and an output file name.

```bash
python3 create_playlist.py -c <cover_image_or_video> -a <audio_file_1> <audio_file_2> ... -o <output_video_file>
```

### Example

```bash
python3 create_playlist.py -c cover.png -a song1.mp3 song2.mp3 song3.mp3 -o output/playlist.mp4
```

This command will create a video file named `playlist.mp4` in the `output` directory. The video will display `cover.png` as the visual, and the audio will be a concatenation of `song1.mp3`, `song2.mp3`, and `song3.mp3`.
