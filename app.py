from flask import Flask, request, render_template, send_from_directory, after_this_request
import subprocess
import os
import uuid
import sys
from werkzeug.utils import secure_filename
import shutil

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['OUTPUT_FOLDER'] = 'output'

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/create_video', methods=['POST'])
def create_video():
    if 'cover' not in request.files or 'audio' not in request.files:
        return 'Missing files', 400

    cover_file = request.files['cover']
    audio_files = request.files.getlist('audio')

    if cover_file.filename == '' or not any(f.filename for f in audio_files):
        return 'No selected file', 400

    # Save files
    unique_id = str(uuid.uuid4())
    upload_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_id)
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], unique_id)
    os.makedirs(upload_path, exist_ok=True)
    os.makedirs(output_path, exist_ok=True)

    cover_filename = secure_filename(cover_file.filename)
    cover_path = os.path.join(upload_path, cover_filename)
    cover_file.save(cover_path)

    audio_paths = []
    for audio_file in audio_files:
        audio_filename = secure_filename(audio_file.filename)
        audio_path = os.path.join(upload_path, audio_filename)
        audio_file.save(audio_path)
        audio_paths.append(audio_path)

    output_filename = "playlist.mp4"
    output_filepath = os.path.join(output_path, output_filename)

    # Create video
    create_video_playlist(cover_path, audio_paths, output_filepath)

    @after_this_request
    def cleanup(response):
        shutil.rmtree(upload_path)
        shutil.rmtree(output_path)
        return response

    return send_from_directory(output_path, output_filename, as_attachment=True)


def create_video_playlist(cover, audio_files, output):
    # Base ffmpeg command
    ffmpeg_cmd = ["ffmpeg"]

    # Add cover image/video
    is_image = cover.lower().endswith(('.png', '.jpg', '.jpeg', '.bmp', '.gif'))
    if is_image:
        ffmpeg_cmd.extend(["-loop", "1"])
    ffmpeg_cmd.extend(["-i", cover])

    # Add audio files
    for audio_file in audio_files:
        ffmpeg_cmd.extend(["-i", audio_file])

    # Build the filter complex for concatenating audio
    if len(audio_files) > 1:
        filter_complex = "".join([f"[{i+1}:a]" for i in range(len(audio_files))])
        filter_complex += f"concat=n={len(audio_files)}:v=0:a=1[a]"
        ffmpeg_cmd.extend(["-filter_complex", filter_complex, "-map", "0:v", "-map", "[a]"])
    else:
        ffmpeg_cmd.extend(["-map", "0:v", "-map", "1:a"])


    # Add codec and other options
    if is_image:
        ffmpeg_cmd.extend(["-c:v", "libx264"])
    else:
        ffmpeg_cmd.extend(["-c:v", "copy"])

    ffmpeg_cmd.extend(["-c:a", "aac", "-b:a", "192k", "-shortest", output])

    print("Running FFmpeg command:")
    print(" ".join(ffmpeg_cmd))

    # Run the command
    try:
        subprocess.run(ffmpeg_cmd, check=True)
        print(f"Video created successfully: {output}")
    except subprocess.CalledProcessError as e:
        print(f"Error creating video: {e}", file=sys.stderr)


if __name__ == '__main__':
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)
    app.run(debug=True)
