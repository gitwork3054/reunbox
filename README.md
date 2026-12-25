# Reunbox (Django)

    pip install -r requirements.txt
    export DEBUG=1 OWNER_EMAIL=you@example.com RZP_KEY=rzp_test_x RZP_SECRET=x
    python manage.py migrate
    python manage.py createsuperuser   # use OWNER_EMAIL
    python manage.py runserver

Store: http://127.0.0.1:8000  Admin: /admin/  Add a phone and tick "published".

Live: unset DEBUG; set SECRET_KEY, HOSTS, RZP_WEBHOOK_SECRET (webhook /api/webhook, payment.captured),
optional SHIPPING; run `python manage.py collectstatic`, then `gunicorn reunbox.wsgi` behind HTTPS.
Back up db.sqlite3 and media/.

Not built: brand/category manager, customer private notes, sales dashboard, store settings screen,
automatic refunds, email verification, password reset. Suspend a customer by unticking "Active".

## Render client preview

Use a Python web service with build command `bash build.sh` and start command
`bash start.sh`. Set `CLIENT_PREVIEW=1`, `DEBUG=0`, and a unique random
`SECRET_KEY` in the host's secret settings. The Render hostname is allowed automatically;
health check: `/healthz`. Preview mode generates five fictional product listings
and disables actual Razorpay payments. No real accounts or database are included.
SQLite and generated media are temporary on an ephemeral free service; do not
use this deployment for real orders or customer information.
