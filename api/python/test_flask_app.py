import pytest
import sys
import os
import json

# Add current directory to path so we can import index.py
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from index import app, responder, client

@pytest.fixture
def client_app():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_health_check(client_app):
    """Test that the API health check operates properly."""
    response = client_app.get('/api/health')
    assert response.status_code == 200
    data = json.loads(response.data.decode('utf-8'))
    assert data['status'] == 'healthy'
    assert 'version' in data

def test_chat_empty_message(client_app):
    """Test the chat endpoint when provided an empty message."""
    response = client_app.post('/api/chat', json={'message': ''})
    assert response.status_code == 200
    data = json.loads(response.data.decode('utf-8'))
    assert data['response'] == 'Please enter a message.'

def test_chat_intelligent_local_logic(client_app, mocker):
    """Test chat utilizing the local keyword engine without hitting OpenAI."""
    # Force client to None to trigger local logic
    mocker.patch('index.client', None)
    
    response = client_app.post('/api/chat', json={
        'message': 'What is the salary of a web developer?',
        'context': {'user_id': 'test_user', 'session_id': 'mocked_session_string'}
    })
    
    assert response.status_code == 200
    data = json.loads(response.data.decode('utf-8'))
    assert 'Salary Information for Tech Careers' in data['response']
    assert data['session_id'] == 'mocked_session_string'

def test_chat_mock_openai_logic(client_app, mocker):
    """Test chat extracting network intent assuming an active OpenAI connection."""
    
    # Mock the nested OpenAI structure
    mock_choice = mocker.MagicMock()
    mock_choice.message.content = "This is a mocked high-intelligence response from ChatGPT."
    
    mock_response = mocker.MagicMock()
    mock_response.choices = [mock_choice]
    
    mock_create = mocker.MagicMock(return_value=mock_response)
    
    # Mock the client object itself
    mock_client_instance = mocker.MagicMock()
    mock_client_instance.chat.completions.create = mock_create
    
    # Inject it into the index module
    mocker.patch('index.client', mock_client_instance)

    response = client_app.post('/api/chat', json={
        'message': 'Give me a highly advanced software engineering roadmap.',
        'context': {'user_id': 'test_user'}
    })
    
    assert response.status_code == 200
    data = json.loads(response.data.decode('utf-8'))
    assert data['response'] == "This is a mocked high-intelligence response from ChatGPT."
    
    # Assert network wrapper was called
    mock_create.assert_called_once()
