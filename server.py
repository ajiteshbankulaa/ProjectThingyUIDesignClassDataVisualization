#!/usr/bin/env python3
"""
Simple HTTP server to serve the SALT Dashboard
Run this script and visit http://localhost:8000/index.html
"""

import http.server
import socketserver
import os
import webbrowser
from pathlib import Path

PORT = 8000
DIRECTORY = Path(__file__).parent

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

def main():
    os.chdir(DIRECTORY)

    with socketserver.TCPServer(("", PORT), CustomHTTPRequestHandler) as httpd:
        print(f"SALT Dashboard Server Started")
        print(f"Visit: http://localhost:{PORT}/index.html")
        print(f"Serving files from: {DIRECTORY}")
        print(f"Press Ctrl+C to stop the server")
        print()

        try:
            webbrowser.open(f"http://localhost:{PORT}/index.html")
        except:
            pass

        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")

if __name__ == "__main__":
    main()