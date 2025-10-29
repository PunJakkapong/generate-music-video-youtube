import express from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { spawn, execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

// --- FFmpeg Check ---
// Checks if FFmpeg is installed and accessible in the system's PATH.
function checkFfmpeg() {
    try {
        execSync('ffmpeg -version', { stdio: 'ignore' });
    } catch (error) {
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        console.error('!!! FFMPEG NOT FOUND !!!');
        console.error('!!! FFmpeg is not installed or not available in your PATH. !!!');
        console.error('!!! Please install FFmpeg to use this application.       !!!');
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        process.exit(1); // Exit the application if FFmpeg is not found.
    }
}
// --- End FFmpeg Check ---

const app = express();
const port = 3000;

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
        fs.unlink(coverPath, (err) => {
            if (err) console.error(`Failed to delete cover file: ${coverPath}`, err);
        });
        audioPaths.forEach(p => {
            fs.unlink(p, (err) => {
                if (err) console.error(`Failed to delete audio file: ${p}`, err);
            });
        });
        fs.rm(outputDir, { recursive: true, force: true }, (err) => {
             if (err) console.error(`Failed to delete output directory: ${outputDir}`, err);
        });
    };

    createVideoPlaylist(coverPath, audioPaths, outputPath, (err) => {
        if (err) {
            console.error(err);
            if (!res.headersSent) {
                res.status(500).send('Error creating video');
            }
            cleanup(); // Clean up on error
            return;
        }

        res.download(outputPath, (downloadErr) => {
            if (downloadErr) {
                console.error(downloadErr);
            }
            cleanup(); // Clean up after download attempt
        });
    });
});

function createVideoPlaylist(cover: string, audioFiles: string[], output: string, callback: (err: Error | null) => void) {
    let called = false;
    const done = (err: Error | null) => {
        if (!called) {
            called = true;
            callback(err);
        }
    };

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

    console.log('Running FFmpeg with args:', ['ffmpeg', ...args].join(' '));

    const ffmpeg = spawn('ffmpeg', args);

    ffmpeg.on('close', (code) => {
        if (code === 0) {
            done(null);
        } else {
            done(new Error(`ffmpeg process exited with code ${code}`));
        }
    });

    ffmpeg.stderr.on('data', (data) => {
        console.error(`ffmpeg stderr: ${data}`);
    });

    ffmpeg.on('error', (err) => {
        done(err);
    });
}

// Run the FFmpeg check before starting the server
checkFfmpeg();

app.listen(port, () => {
    if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');
    if (!fs.existsSync('output')) fs.mkdirSync('output');
    console.log(`Server is running at http://localhost:${port}`);
});
