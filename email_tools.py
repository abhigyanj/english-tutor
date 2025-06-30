import base64
from email.message import EmailMessage

from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request

import os
import pickle


def send_mail(email, subject, content, html=False):
	SCOPES = ['https://www.googleapis.com/auth/gmail.compose']
	creds = None

	if os.path.exists('token.pickle'):
		with open('token.pickle', 'rb') as token:
			creds = pickle.load(token)

	if not creds or not creds.valid:
		if creds and creds.expired and creds.refresh_token:
			creds.refresh(Request())
		else:
			flow = InstalledAppFlow.from_client_secrets_file(
				'./secret.json', SCOPES)
			# creds = flow.run_local_server(port=0)
			print("Invalid creds")
			return
		with open('token.pickle', 'wb') as token:
			pickle.dump(creds, token)

	try:
		service = build("gmail", "v1", credentials=creds)
		
		message = EmailMessage()
		message['MIME-Version'] = '1.0'
		message.add_header('Content-Type', 'multipart/related')

		if not html:
			message.add_alternative(f"<p>{content}</p>", subtype='html')
		else:
			message.add_alternative(content, subtype='html')
			
		message["To"] = email
		message["Subject"] = subject
		
		encoded_message = base64.urlsafe_b64encode(message.as_bytes()).decode()
		create_message = {"raw": encoded_message}

		send_message = (
			service.users()
			.messages()
			.send(userId="me", body=create_message)
			.execute()
		)
		print(f'Message Id: {send_message["id"]}')

	except HttpError as error:
		print(f"An error occurred: {error}")
		send_message = None

	return send_message

if __name__ == "__main__":
	send_mail("abhigyanjj@gmail.com", "test", "testing")

