#!/usr/bin/env python3
"""Make docs/images/trailer.webp and .scratch/trailer.mp4 from the film in film/.

Run it from anywhere, without arguments. It works in a temporary folder: it fetches Cinetic at one
fixed commit, installs the Python packages into a virtual environment, renders, and replaces the
two files at the end. README.md in this folder says what has to be installed.
"""

import base64
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

CINETIC_REPOSITORY = "https://github.com/Leonxlnx/cinetic.git"
CINETIC_COMMIT = "07e41b240ad41e3831732b2257e491882b6c4ef3"
PYTHON_PACKAGES = ["numpy==2.6.0", "opencv-python-headless==5.1.0.95", "playwright==1.66.1"]

HERE = Path(__file__).resolve().parent
FILM_PAGE = HERE / "film" / "trailer.html"
REPOSITORY = HERE.parents[3]
WEBP_TARGET = REPOSITORY / "docs" / "images" / "trailer.webp"
MP4_TARGET = REPOSITORY / ".scratch" / "trailer.mp4"  # for posts; git ignores .scratch/

# The README shows the WebP; it has to stay under 10 MB.
WEBP_WIDTH = 1024
WEBP_FRAME_STEP = 3  # every third frame of the 60 fps film
WEBP_QUALITY = 70
WEBP_LIMIT_BYTES = 10_000_000


def run(*command, cwd=None):
    subprocess.run([str(part) for part in command], cwd=cwd, check=True)


def check_requirements():
    missing = [tool for tool in ("git", "ffmpeg", "img2webp") if not shutil.which(tool)]
    if missing or sys.version_info < (3, 12):
        sys.exit(f"Needs Python 3.12 or newer, and on the PATH: {', '.join(missing) or 'nothing more'}.")


def fetch_cinetic(folder):
    folder.mkdir()
    run("git", "init", "--quiet", cwd=folder)
    run("git", "fetch", "--quiet", "--depth", "1", CINETIC_REPOSITORY, CINETIC_COMMIT, cwd=folder)
    run("git", "checkout", "--quiet", "FETCH_HEAD", cwd=folder)


def render_trailer_files(work):
    """Runs inside the virtual environment, with Cinetic's scripts on the import path."""
    import canvas_movie
    from playwright.sync_api import sync_playwright

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", args=["--mute-audio", "--disable-gpu"])
        root, url = canvas_movie.source(FILM_PAGE, None)
        canvas_movie.export(browser, root, url, work / "master.mp4", threads=4)
        shrink_mp4(work)
        render_webp(browser, canvas_movie, work)
        browser.close()


def shrink_mp4(work):
    """Cinetic writes a large master file. Flat colors need far fewer bits for the same picture."""
    run("ffmpeg", "-v", "error", "-i", work / "master.mp4", "-c:v", "libx264", "-preset", "veryslow", "-tune", "animation",
        "-crf", "24", "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709",
        "-color_trc", "bt709", "-movflags", "+faststart", work / "trailer.mp4")


def render_webp(browser, canvas_movie, work):
    """Takes the frames from the canvas and not from the MP4, which is already compressed."""
    page = browser.new_page()
    page.goto(f"{FILM_PAGE.as_uri()}?cinetic=render")
    width, height, fps, frames, _ = canvas_movie.spec(page.evaluate(canvas_movie.START), WEBP_WIDTH)
    grab = page.evaluate_handle(canvas_movie.BUILD, [width, height])
    # key frames often (-kmax): between them, traces of moved parts stay in the sky
    arguments = ["-loop", "0", "-kmin", "3", "-kmax", "6", "-lossy", "-q", str(WEBP_QUALITY), "-m", "4"]
    pictures = []  # [file, start in ms]; a picture that stands still is stored once and shown longer
    last_picture = None
    for frame in range(0, frames, WEBP_FRAME_STEP):
        picture = base64.b64decode(grab.evaluate("(take, args) => take(args)", [[frame], frame]))
        if picture != last_picture:
            png = work / f"frame-{frame:05}.png"
            png.write_bytes(picture)
            pictures.append((png, round(frame * 1000 / fps)))
            last_picture = picture
    ends = [start for _, start in pictures[1:]] + [round(frames * 1000 / fps)]
    for (png, start), end in zip(pictures, ends):
        arguments += ["-d", str(end - start), str(png)]
    # img2webp reads its arguments from a file: there are too many for one command
    argument_file = work / "webp-arguments.txt"
    argument_file.write_text("\n".join([*arguments, "-o", str(work / "trailer.webp")]))
    run("img2webp", argument_file)


def main():
    check_requirements()
    with tempfile.TemporaryDirectory(prefix="readwhen-trailer-") as folder:
        work = Path(folder)
        fetch_cinetic(work / "cinetic")
        run(sys.executable, "-m", "venv", work / "venv")
        python = work / "venv" / "bin" / "python"
        run(python, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", *PYTHON_PACKAGES)
        scripts = work / "cinetic" / "skills" / "cinetic-studio" / "scripts"
        subprocess.run([str(python), __file__, "--render", str(work)], check=True,
                       env={**os.environ, "PYTHONPATH": str(scripts), "PYTHONDONTWRITEBYTECODE": "1"})
        size = (work / "trailer.webp").stat().st_size
        if size > WEBP_LIMIT_BYTES:
            sys.exit(f"trailer.webp has {size} bytes, over the limit of {WEBP_LIMIT_BYTES}. Lower WEBP_WIDTH or raise WEBP_FRAME_STEP.")
        for target in (WEBP_TARGET, MP4_TARGET):
            target.parent.mkdir(exist_ok=True)
            shutil.copyfile(work / target.name, target)
            print(target, target.stat().st_size, "bytes")


if __name__ == "__main__":
    if sys.argv[1:2] == ["--render"]:
        render_trailer_files(Path(sys.argv[2]))
    else:
        main()
