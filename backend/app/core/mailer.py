"""SMTP helper for account verification messages."""

import smtplib
import ssl
from email.message import EmailMessage


def send_verification_code(config, recipient, code):
    username = config.get("MAIL_USERNAME", "").strip()
    password = config.get("MAIL_PASSWORD", "")
    sender = config.get("MAIL_DEFAULT_SENDER", "").strip() or username
    server_name = config.get("MAIL_SERVER", "").strip()
    if not server_name or not username or not password or not sender:
        raise ValueError("SMTP credentials are incomplete.")

    message = EmailMessage()
    message["Subject"] = "Verify your Skinora email"
    message["From"] = sender
    message["To"] = recipient
    message.set_content(
        "Welcome to Skinora.\n\n"
        f"Your email verification code is: {code}\n\n"
        f"This code expires in {config['OTP_EXPIRY_MINUTES']} minutes. "
        "If you did not create this account, you can ignore this email."
    )

    context = ssl.create_default_context()
    port = config["MAIL_PORT"]
    if config.get("MAIL_USE_SSL"):
        with smtplib.SMTP_SSL(server_name, port, timeout=20, context=context) as smtp:
            smtp.login(username, password.replace(" ", ""))
            smtp.send_message(message)
        return

    with smtplib.SMTP(server_name, port, timeout=20) as smtp:
        smtp.ehlo()
        if config.get("MAIL_USE_TLS"):
            smtp.starttls(context=context)
            smtp.ehlo()
        smtp.login(username, password.replace(" ", ""))
        smtp.send_message(message)
