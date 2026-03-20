import os
from html import escape

import resend
from backend.config import get_config_class

config = get_config_class()
resend.api_key = config.RESEND_API_KEY

def send_mail(email, subject, content, html=False):
    try:
        # Send emails from the verified domain
        sender_email = "hello@englishtutoring.tech"
        
        params = {
            "from": sender_email,
            "to": email,
            "subject": subject,
        }

        if html:
            params["html"] = content
        else:
            params["html"] = f"<p>{escape(str(content or ''))}</p>"

        response = resend.Emails.send(params)
        print(f"Message Id: {response.get('id')}")
        return response

    except Exception as error:
        print(f"An error occurred: {error}")
        return None
