import os
import resend
from backend.config import get_config_class

config = get_config_class()
resend.api_key = config.RESEND_API_KEY

def send_mail(email, subject, content, html=False):
    try:
        # Resend requires a verified domain to use custom sender emails.
        # Until a domain is verified on Resend, we MUST use a testing domain
        # or the default onboarding@resend.dev domain.
        sender_email = "onboarding@resend.dev"
        
        # When sending from onboarding@resend.dev, you can only send to the email
        # address associated with the Resend account.
        params = {
            "from": sender_email,
            "to": email,
            "subject": subject,
        }

        if html:
            params["html"] = content
        else:
            params["html"] = f"<p>{content}</p>"

        response = resend.Emails.send(params)
        print(f"Message Id: {response.get('id')}")
        return response

    except Exception as error:
        print(f"An error occurred: {error}")
        return None
