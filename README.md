# Video Playlist Creator

This application creates a video playlist from a list of audio files and a cover image or video. This is useful for creating a single video file from a music album or a podcast series to upload to platforms like YouTube.

## Prerequisites

- Node.js
- npm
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

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run the application:**
   ```bash
   npm start
   ```
   The application will check if FFmpeg is installed and accessible. If not, it will display an error message and exit.

3. **Open your browser:**
   Navigate to `http://localhost:3000` to use the application.

## Troubleshooting

### `Error: spawn ffmpeg ENOENT`

This error means that the application could not find the `ffmpeg` executable. To fix this, please ensure that:
1. FFmpeg is installed on your system.
2. The directory containing the `ffmpeg` executable is included in your system's `PATH` environment variable.

You can verify the installation by running `ffmpeg -version` in your terminal. If this command works, the application should be able to find it as well.
