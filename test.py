
import socket

server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)

server.bind(("0.0.0.0", 5000))
server.listen(5)

print("Server is waiting for a connection...")

connection, address = server.accept()

print("Connected device:", address)

while True:
    data = connection.recv(1024)

    if not data:
        break

    print("Received:", data.decode())

    connection.sendall(b"Message received successfully!")

connection.close()
server.close()
