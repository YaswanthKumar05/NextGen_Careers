import requests
import json
import os
import sys

def test_ai_tutor():
    url = "http://localhost:5000/api/chat"
    payload = {
        "message": "Tell me a joke about software engineers.",
        "context": {
            "profile": {
                "name": "Test User",
                "branch": "Computer Science",
                "year": "3rd Year",
                "careerInterest": "Software Development"
            }
        }
    }
    
    print(f"Testing AI Tutor at {url}...")
    try:
        # Reconfigure stdout for UTF-8 to handle emojis in Windows terminal
        import io
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
        
        response = requests.post(url, json=payload, timeout=30)
        if response.status_code == 200:
            result = response.json()
            print("SUCCESS: AI Tutor responded!")
            print("-" * 50)
            print(result.get('response', 'No response field in JSON'))
            print("-" * 50)
            return True
        else:
            print(f"FAILED: Status code {response.status_code}")
            print(response.text)
            return False
    except Exception as e:
        print(f"ERROR: {e}")
        return False

if __name__ == "__main__":
    test_ai_tutor()
