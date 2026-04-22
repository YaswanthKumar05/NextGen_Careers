import os
import sys
from dotenv import load_dotenv

# Add the directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../api/python')))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'api/python')))

from index import IntelligentCareerResponder, gemini_api_key

print(f"Gemini API Key: {gemini_api_key[:5] if gemini_api_key else 'None'}...")

responder = IntelligentCareerResponder()
try:
    response = responder.generate_intelligent_response("What is the capital of France?", context={})
    print(f"Response: {response}")
except Exception as e:
    import traceback
    traceback.print_exc()
