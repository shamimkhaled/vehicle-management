import socket
import threading
import sys

TARGET_HOST = '127.0.0.1'
TARGET_PORT = 3001

def forward(src_sock, dst_sock):
    try:
        while True:
            data = src_sock.recv(65536)
            if not data:
                break
            dst_sock.sendall(data)
    except Exception:
        pass
    finally:
        try:
            src_sock.close()
        except Exception:
            pass
        try:
            dst_sock.close()
        except Exception:
            pass

def handle_client(client_sock):
    try:
        remote_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        remote_sock.connect((TARGET_HOST, TARGET_PORT))
        t1 = threading.Thread(target=forward, args=(client_sock, remote_sock), daemon=True)
        t2 = threading.Thread(target=forward, args=(remote_sock, client_sock), daemon=True)
        t1.start()
        t2.start()
        t1.join()
        t2.join()
    except Exception:
        try:
            client_sock.close()
        except Exception:
            pass

def start_listener(port):
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try:
        server.bind(('0.0.0.0', port))
        server.listen(128)
        print(f"TCP Stream Forwarder: Port {port} -> {TARGET_PORT} (Supports HTTP & WebSockets)")
        while True:
            client_sock, _ = server.accept()
            threading.Thread(target=handle_client, args=(client_sock,), daemon=True).start()
    except Exception as e:
        print(f"Failed to bind on port {port}: {e}")

if __name__ == '__main__':
    ports = [3000, 3002]
    threads = []
    for p in ports:
        t = threading.Thread(target=start_listener, args=(p,), daemon=True)
        t.start()
        threads.append(t)
    for t in threads:
        t.join()
