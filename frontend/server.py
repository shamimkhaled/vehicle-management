import subprocess
import time
import sys

def main():
    print("Starting Next.js dev server with persistent stdin pipe...")
    proc = subprocess.Popen(
        ["./node_modules/.bin/next", "dev", "-H", "0.0.0.0", "-p", "3000"],
        stdin=subprocess.PIPE,
        stdout=sys.stdout,
        stderr=sys.stderr,
    )
    try:
        while True:
            time.sleep(1)
            if proc.poll() is not None:
                print(f"Next.js process exited with code {proc.returncode}")
                break
    except KeyboardInterrupt:
        proc.terminate()

if __name__ == "__main__":
    main()
