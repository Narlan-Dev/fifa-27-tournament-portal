# fifa.arnexs.com on the Ubuntu server, following the pattern of the other sites there.
# certbot adds the 443 listener and the HTTP redirect.
# Per address: generous for people, too tight for a script. Names are shared by every site on the server.
limit_req_zone $binary_remote_addr zone=fifa_api:1m rate=60r/m;
limit_conn_zone $binary_remote_addr zone=fifa_conn:1m;

server {
    listen 80;
    server_name fifa.arnexs.com;
    root /var/www/fifa.arnexs.com/dist;
    index index.html;

    gzip on;
    gzip_min_length 1000;
    gzip_types text/css application/javascript image/svg+xml;

    add_header X-Content-Type-Options "nosniff" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload";
    add_header X-XSS-Protection "1; mode=block";
    add_header Referrer-Policy "strict-origin" always;
    add_header Permissions-Policy "geolocation=(),midi=(),sync-xhr=(),microphone=(),camera=(),magnetometer=(),gyroscope=(),fullscreen=(self),payment=()" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.r2.cloudflarestorage.com; font-src 'self'; connect-src 'self' https://*.firebaseio.com https://*.firebasedatabase.app https://identitytoolkit.googleapis.com https://securetoken.googleapis.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
    add_header X-Frame-Options "DENY" always;

    # Receipts service (deploy/systemd/fifa-api.service). The prefix /api is stripped.
    location ^~ /api/ {
        client_max_body_size 21m;
        limit_req zone=fifa_api burst=30 nodelay;
        limit_req_status 429;
        limit_conn fifa_conn 6;
        limit_conn_status 429;
        client_body_timeout 30s;
        proxy_pass http://127.0.0.1:8787/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        expires -1;
        try_files $uri /index.html;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    # Hashed file names: safe to cache for good.
    location ~ ^/(js|css|fonts|images)/ {
        access_log off;
        expires max;
        try_files $uri =404;
    }

    location ~ /\.(?!well-known) {
        deny all;
    }
}
