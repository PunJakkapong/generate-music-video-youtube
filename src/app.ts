import express from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

const app = express();
const port = 3000;

// Use a temporary directory for uploads that Multer can manage
const upload = multer({ dest: 'uploads/' });

app.use(express.static('public'));

app.post('/create_video', upload.fields([{ name: 'cover', maxCount: 1 }, { name: 'audio' }]), (req, res) => {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!files || !files['cover'] || !files['audio']) {
        return res.status(400).send('Missing cover or audio files.');
    }

    const coverFile = files['cover'][0];
    const audioFiles = files['audio'];

    const uniqueId = uuidv4();
    const outputDir = path.join('output', uniqueId);
    fs.mkdirSync(outputDir, { recursive: true });

    const coverPath = coverFile.path;
    const audioPaths = audioFiles.map(file => file.path);
    const outputPath = path.join(outputDir, 'playlist.mp4');

    const cleanup = () => {
        // Clean up uploaded files
        fs.unlink(coverPath, (err) => {
            if (err) console.error(`Failed to delete cover file: ${coverPath}`, err);
        });
        audioPaths.forEach(p => {
            fs.unlink(p, (err) => {
                if (err) console.error(`Failed to delete audio file: ${p}`, err);
            });
        });
        // Clean up output directory
        fs.rm(outputDir, { recursive: true, force: true }, (err) => {
             if (err) console.error(`Failed to delete output directory: ${outputDir}`, err);
        });
    };

    createVideoPlaylist(coverPath, audioPaths, outputPath, (err) => {
        if (err) {
            console.error(err);
            cleanup(); // Clean up on error
            return res.status(500).send('Error creating video');
        }

        res.download(outputPath, (downloadErr) => {
            if (downloadErr) {
                console.error(downloadErr);
            }
            cleanup(); // Clean up after download
        });
    });
});

function createVideoPlaylist(cover: string, audioFiles: string[], output: string, callback: (err: Error | null) => void) {
    const args: string[] = [];
    const isImage = ['.png', '.jpg', '.jpeg', '.bmp', '.gif'].includes(path.extname(cover).toLowerCase());

    if (isImage) {
        args.push('-loop', '1');
    }
    args.push('-i', cover);

    audioFiles.forEach(file => {
        args.push('-i', file);
    });

    if (audioFiles.length > 1) {
        const filterComplex = audioFiles.map((_, i) => `[${i + 1}:a]`).join('') + `concat=n=${audioFiles.length}:v=0:a=1[a]`;
        args.push('-filter_complex', filterComplex, '-map', '0:v', '-map', '[a]');
    } else {
        args.push('-map', '0:v', '-map', '1:a');
    }

    if (isImage) {
        args.push('-c:v', 'libx264');
    } else {
        args.push('-c:v', 'copy');
    }

    args.push('-c:a', 'aac', '-b:a', '192k', '-shortest', output);

    console.log('Running FFmpeg with args:', args);

    const ffmpeg = spawn('ffmpeg', args);

    ffmpeg.on('close', (code) => {
        if (code === 0) {
            callback(null);
        } else {
            callback(new Error(`ffmpeg process exited with code ${code}`));
        }
    });

    ffmpeg.stderr.on('data', (data) => {
        console.error(`ffmpeg stderr: ${data}`);
    });

    ffmpeg.on('error', (err) => {
        callback(err);
    });
}

app.listen(port, () => {
    // Ensure upload and output directories exist
    if (!fs.existsSync('uploads')) {
        fs.mkdirSync('uploads');
    }
    if (!fs.existsSync('output')) {
        fs.mkdirSync('output');
    }
    console.log(`Server is running at http://localhost:${port}`);
});
