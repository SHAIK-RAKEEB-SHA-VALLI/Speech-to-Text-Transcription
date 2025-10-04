document.addEventListener('DOMContentLoaded', () => {
    // Initialize lucide icons
    lucide.createIcons();

    // Check for browser support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    // DOM Elements
    const recordBtn = document.getElementById('record-btn');
    const recordBtnText = document.getElementById('record-btn-text');
    const copyBtn = document.getElementById('copy-btn');
    const clearBtn = document.getElementById('clear-btn');
    const transcriptEl = document.getElementById('transcript');
    const statusIndicator = document.getElementById('status-indicator');
    const statusText = document.getElementById('status-text');
    const messageBox = document.getElementById('message-box');
    const languageSelect = document.getElementById('language-select');
    const wordCountEl = document.getElementById('word-count');
    const charCountEl = document.getElementById('char-count');
    const copySuccessMsg = document.getElementById('copy-success-msg');

    let recognition;
    let isRecording = false;
    let finalTranscript = '';

    if (!SpeechRecognition) {
        showMessage('Speech recognition is not supported. Please use a modern browser like Chrome or Edge.', 'error');
        [recordBtn, copyBtn, clearBtn, languageSelect].forEach(el => el.disabled = true);
        return;
    } else {
        recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
    }

    // --- Event Handlers for SpeechRecognition ---
    recognition.onstart = () => {
        isRecording = true;
        updateStatus('listening');
    };

    recognition.onend = () => {
        isRecording = false;
        updateStatus('idle');
    };

    recognition.onerror = (event) => {
        let errorMsg = 'An error occurred.';
        if (event.error === 'no-speech') errorMsg = 'No speech detected. Please try again.';
        else if (event.error === 'audio-capture') errorMsg = 'Microphone not found or not working.';
        else if (event.error === 'not-allowed') errorMsg = 'Microphone access was denied. Please enable it in your browser settings.';
        showMessage(errorMsg, 'error');
        updateStatus('error');
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
            const transcriptPart = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcriptPart;
            } else {
                interimTranscript += transcriptPart;
            }
        }
        // Auto-capitalize sentences
        const fullText = finalTranscript + interimTranscript;
        transcriptEl.value = capitalizeSentences(fullText);
        updateCounts();
    };
    
    // --- Event Handlers for Buttons and Inputs ---
    recordBtn.addEventListener('click', () => {
        if (isRecording) {
            recognition.stop();
        } else {
            finalTranscript = transcriptEl.value;
            recognition.lang = languageSelect.value;
            recognition.start();
        }
    });

    clearBtn.addEventListener('click', () => {
        transcriptEl.value = '';
        finalTranscript = '';
        updateCounts();
    });
    
    copyBtn.addEventListener('click', () => {
        if (transcriptEl.value) {
            // Use execCommand for broader compatibility in sandboxed environments
            const textarea = document.createElement('textarea');
            textarea.value = transcriptEl.value;
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
                showCopySuccess();
            } catch (err) {
                showMessage('Failed to copy text.', 'error');
            }
            document.body.removeChild(textarea);
        }
    });

    transcriptEl.addEventListener('input', updateCounts);

    // --- Helper Functions ---
    function updateStatus(status) {
        statusIndicator.classList.remove('bg-gray-400', 'bg-green-500', 'recording-pulse', 'bg-red-500');
        recordBtn.classList.remove('bg-red-600', 'hover:bg-red-700');
        recordBtn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
        recordBtnText.textContent = 'Start Listening';
        
        switch (status) {
            case 'listening':
                statusText.textContent = 'Listening...';
                statusIndicator.classList.add('bg-green-500', 'recording-pulse');
                recordBtn.classList.remove('bg-indigo-600', 'hover:bg-indigo-700');
                recordBtn.classList.add('bg-red-600', 'hover:bg-red-700');
                recordBtnText.textContent = 'Stop Listening';
                languageSelect.disabled = true;
                break;
            case 'idle':
                statusText.textContent = 'Idle';
                statusIndicator.classList.add('bg-gray-400');
                languageSelect.disabled = false;
                break;
            case 'error':
                statusText.textContent = 'Error';
                statusIndicator.classList.add('bg-red-500');
                languageSelect.disabled = false;
                break;
        }
    }
    
    function showMessage(message, type) {
        messageBox.textContent = message;
        messageBox.classList.remove('hidden', 'bg-red-500', 'bg-blue-500');
        messageBox.classList.add(type === 'error' ? 'bg-red-500' : 'bg-blue-500');
        setTimeout(() => {
            messageBox.classList.add('hidden');
        }, 4000);
    }

    function showCopySuccess() {
        copySuccessMsg.classList.remove('opacity-0', 'translate-y-2');
        setTimeout(() => {
            copySuccessMsg.classList.add('opacity-0', 'translate-y-2');
        }, 2000);
    }
    
    function updateCounts() {
        const text = transcriptEl.value;
        const words = text.trim().split(/\s+/).filter(word => word.length > 0);
        wordCountEl.textContent = `${words.length} words`;
        charCountEl.textContent = `${text.length} characters`;
    }
    
    function capitalizeSentences(text) {
        // Capitalize the very first letter
        let processedText = text.charAt(0).toUpperCase() + text.slice(1);
        // Capitalize letters after sentence-ending punctuation
        processedText = processedText.replace(/([.?!]\s+)([a-z])/g, (match, p1, p2) => p1 + p2.toUpperCase());
        return processedText;
    }
    
    // Initial update
    updateCounts();
});