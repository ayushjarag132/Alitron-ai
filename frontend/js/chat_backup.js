alert("ALITRON JavaScript is running!");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatContent = document.getElementById("chatContent");
const welcomeScreen = document.getElementById("welcomeScreen");
const newChatBtn = document.getElementById("newChatBtn");

let conversationStarted = false;

// Create a message bubble
function addMessage(text, sender) {
    const messageWrapper = document.createElement("div");
    messageWrapper.className = `message-wrapper ${sender}-message`;

    const messageBubble = document.createElement("div");
    messageBubble.className = "message-bubble";

    messageBubble.textContent = text;

    messageWrapper.appendChild(messageBubble);
    chatContent.appendChild(messageWrapper);

    chatContent.scrollTop = chatContent.scrollHeight;

    return messageBubble;
}

// Start chat and hide welcome screen
function startConversation() {
    if (!conversationStarted) {
        conversationStarted = true;

        if (welcomeScreen) {
            welcomeScreen.style.display = "none";
        }
    }
}

// Send message to backend
async function sendMessage(message) {
    startConversation();

    addMessage(message, "user");

    const loadingBubble = addMessage("ALITRON is thinking...", "assistant");

    try {
        const response = await fetch("http://127.0.0.1:8000/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message
            })
        });

        if (!response.ok) {
            throw new Error("Backend returned an error: " + response.status);
        }

        const data = await response.json();

        loadingBubble.textContent = data.reply || "No response received.";

    } catch (error) {
        console.error("ALITRON chat error:", error);

        loadingBubble.textContent =
            "Sorry, I couldn't connect to ALITRON's AI backend. Please check that FastAPI and Ollama are running.";
    }

    chatContent.scrollTop = chatContent.scrollHeight;
}

// Handle form submission
chatForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) {
        return;
    }

    messageInput.value = "";

    sendMessage(message);
});

// Enter to send, Shift + Enter for new line
messageInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        chatForm.requestSubmit();
    }
});

// New chat button
newChatBtn.addEventListener("click", function () {
    chatContent.innerHTML = "";
    conversationStarted = false;

    if (welcomeScreen) {
        chatContent.appendChild(welcomeScreen);
        welcomeScreen.style.display = "block";
    }
});

// Suggestion cards
document.querySelectorAll(".suggestion-card").forEach(function (card) {
    card.addEventListener("click", function () {
        const suggestion = card.querySelector("strong").textContent;
        messageInput.value = suggestion;
        messageInput.focus();
    });
});
console.log("ALITRON chat.js loaded");

chatForm.addEventListener("submit", function (event) {
    event.preventDefault();
    console.log("ALITRON submit event fired!");
});