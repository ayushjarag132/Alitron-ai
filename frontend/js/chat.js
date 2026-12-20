// ========================================
// ALITRON AI - Chat History
// Saves conversations in browser localStorage
// ========================================

const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatContent = document.getElementById("chatContent");
const welcomeScreen = document.getElementById("welcomeScreen");
const newChatBtn = document.getElementById("newChatBtn");
const chatHistoryList = document.getElementById("chatHistoryList");

const STORAGE_KEY = "alitron_chat_history_v1";

let chats = loadChats();
let activeChatId = null;
let conversationStarted = false;


// ========================================
// Load and Save Chat History
// ========================================

function loadChats() {
    try {
        const savedChats = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        return Array.isArray(savedChats) ? savedChats : [];

    } catch (error) {
        console.error("Could not load chat history:", error);
        return [];
    }
}


function saveChats() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(chats)
    );
}


// ========================================
// Create New Chat
// ========================================

function createChat() {

    const chat = {
        id: Date.now().toString() +
            Math.random().toString(16).slice(2),

        title: "New chat",

        messages: [],

        updatedAt: Date.now()
    };

    chats.unshift(chat);

    activeChatId = chat.id;

    saveChats();

    renderChatHistory();

    showWelcome();

    return chat;
}


// ========================================
// Get Active Chat
// ========================================

function getActiveChat() {

    return chats.find(function (chat) {
        return chat.id === activeChatId;
    });

}


// ========================================
// Display Chat History in Sidebar
// ========================================
// Display Chat History in Sidebar
// ========================================

function renderChatHistory() {

    if (!chatHistoryList) return;

    chatHistoryList.innerHTML = "";

    chats.forEach(function (chat) {

        // Main chat row
        const chatRow = document.createElement("div");
        chatRow.className = "chat-history-row";

        // Chat title
        const titleBtn = document.createElement("button");
        titleBtn.className = "chat-history-item";
        titleBtn.textContent = chat.title || "New Chat";
        titleBtn.title = chat.title || "New Chat";

        if (chat.id === activeChatId) {
            titleBtn.classList.add("active");
        }

        titleBtn.addEventListener("click", function () {
            openChat(chat.id);
        });

        // Rename button
        const renameBtn = document.createElement("button");
        renameBtn.className = "chat-action-btn rename-chat-btn";
        renameBtn.textContent = "✏️";
        renameBtn.title = "Rename Chat";

        renameBtn.addEventListener("click", function (event) {

            event.stopPropagation();

            const newTitle = prompt(
                "Enter new chat title:",
                chat.title
            );

            if (newTitle === null || !newTitle.trim()) return;

            chat.title = newTitle.trim().substring(0, 60);
            chat.updatedAt = Date.now();

            saveChats();
            renderChatHistory();
        });

        // Delete button
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "chat-action-btn delete-chat-btn";
        deleteBtn.textContent = "🗑️";
        deleteBtn.title = "Delete Chat";

        deleteBtn.addEventListener("click", function (event) {

            event.stopPropagation();

            const confirmDelete = confirm(
                "Delete this conversation permanently?"
            );

            if (!confirmDelete) return;

            chats = chats.filter(function (item) {
                return item.id !== chat.id;
            });

            saveChats();

            if (activeChatId === chat.id) {

                if (chats.length > 0) {
                    openChat(chats[0].id);
                } else {
                    createChat();
                }

            } else {
                renderChatHistory();
            }
        });

        // Add elements to row
        chatRow.appendChild(titleBtn);
        chatRow.appendChild(renameBtn);
        chatRow.appendChild(deleteBtn);

        chatHistoryList.appendChild(chatRow);

    });

}
// ========================================
// Show Welcome Screen
// ========================================

function showWelcome() {

    chatContent.innerHTML = "";

    if (welcomeScreen) {

        chatContent.appendChild(welcomeScreen);

        welcomeScreen.style.display = "block";

    }

    conversationStarted = false;

}


// ========================================
// Start Conversation
// ========================================

function startConversation() {

    if (!conversationStarted) {

        conversationStarted = true;

        if (welcomeScreen) {
            welcomeScreen.style.display = "none";
        }

    }

}


// ========================================
// Add Message to Chat Screen
// ========================================

function addMessage(text, sender) {

    const messageWrapper = document.createElement("div");

    messageWrapper.className =
        `message-wrapper ${sender}-message`;

    const messageBubble = document.createElement("div");

    messageBubble.className = "message-bubble";

    if (sender === "assistant" && typeof marked !== "undefined") {

    messageBubble.innerHTML = DOMPurify.sanitize(
        marked.parse(text)
    );

} else {

    messageBubble.textContent = text;

}

    messageWrapper.appendChild(messageBubble);

    chatContent.appendChild(messageWrapper);

    chatContent.scrollTop = chatContent.scrollHeight;

    return messageBubble;

}


// ========================================
// Open Previous Conversation
// ========================================

function openChat(chatId) {

    const chat = chats.find(function (item) {
        return item.id === chatId;
    });

    if (!chat) return;

    activeChatId = chatId;

    chatContent.innerHTML = "";

    conversationStarted = chat.messages.length > 0;

    if (!conversationStarted && welcomeScreen) {

        chatContent.appendChild(welcomeScreen);

        welcomeScreen.style.display = "block";

    } else {

        if (welcomeScreen) {
            welcomeScreen.style.display = "none";
        }

        chat.messages.forEach(function (message) {

            addMessage(
                message.text,
                message.sender
            );

        });

    }

    renderChatHistory();

}


// ========================================
// Save Message to Current Conversation
// ========================================

function saveMessage(sender, text) {

    let chat = getActiveChat();

    if (!chat) {
        chat = createChat();
    }

    chat.messages.push({

        sender: sender,

        text: text,

        timestamp: Date.now()

    });

    chat.updatedAt = Date.now();

    // Set conversation title from first user message
    if (
        chat.title === "New chat" &&
        sender === "user"
    ) {

        chat.title = text.trim().slice(0, 36);

        if (!chat.title) {
            chat.title = "New chat";
        }

    }

    // Put recently updated conversations first
    chats.sort(function (a, b) {
        return b.updatedAt - a.updatedAt;
    });

    saveChats();

    renderChatHistory();

}


// ========================================
// Send Message to AI Backend
// ========================================

async function sendMessage(message) {

    if (!activeChatId || !getActiveChat()) {
        createChat();
    }

    startConversation();

    // Show user message
    addMessage(message, "user");

    // Save user message
    saveMessage("user", message);

    // Show loading message
    const loadingBubble = addMessage(
        "ALITRON is thinking...",
        "assistant"
    );

    try {

        const response = await fetch(
            "http://127.0.0.1:8000/api/chat",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message
                })
            }
        );

        if (!response.ok) {

            throw new Error(
                "Backend returned an error: " +
                response.status
            );

        }

        const data = await response.json();

        const reply = data.reply ||
            "No response received.";

        // Display AI response
        loadingBubble.textContent = reply;

        // Save AI response
        saveMessage("assistant", reply);

    } catch (error) {

        console.error(
            "ALITRON chat error:",
            error
        );

        const errorMessage =
            "Sorry, I couldn't connect to ALITRON's AI backend. Please check that FastAPI and Ollama are running.";

        loadingBubble.textContent = errorMessage;

        saveMessage(
            "assistant",
            errorMessage
        );

    }

    chatContent.scrollTop =
        chatContent.scrollHeight;

}


// ========================================
// Handle Send Button
// ========================================

chatForm.addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const message = messageInput.value.trim();

        if (!message) return;

        messageInput.value = "";

        sendMessage(message);

    }
);


// ========================================
// Enter to Send
// Shift + Enter for New Line
// ========================================

messageInput.addEventListener(
    "keydown",
    function (event) {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();

            chatForm.requestSubmit();

        }

    }
);


// ========================================
// New Chat Button
// ========================================

newChatBtn.addEventListener(
    "click",
    function () {

        createChat();

    }
);


// ========================================
// Suggestion Cards
// ========================================

document.querySelectorAll(
    ".suggestion-card"
).forEach(function (card) {

    card.addEventListener(
        "click",
        function () {

            const suggestion =
                card.querySelector("strong")?.textContent;

            if (suggestion) {

                messageInput.value = suggestion;

                messageInput.focus();

            }

        }
    );

});


// ========================================
// Restore Previous Chats on Page Load
// ========================================

if (chats.length > 0) {

    chats.sort(function (a, b) {
        return b.updatedAt - a.updatedAt;
    });

    openChat(chats[0].id);

} else {

    createChat();

}

console.log("ALITRON Chat History is ready!");
// ALITRON User Account
const userData = JSON.parse(
    localStorage.getItem("alitron_user") || "{}"
);

const loggedInUser = document.getElementById("loggedInUser");

if (loggedInUser) {
    loggedInUser.textContent =
        userData.name || userData.email || "ALITRON User";
}

// ALITRON Logout
// ALITRON Account Menu

const accountTrigger = document.getElementById("accountTrigger");
const accountPopover = document.getElementById("accountPopover");

const accountName = document.getElementById("accountName");
const accountAvatar = document.getElementById("accountAvatar");

const popoverName = document.getElementById("popoverName");
const popoverAvatar = document.getElementById("popoverAvatar");
const popoverEmail = document.getElementById("popoverEmail");

const accountUser = JSON.parse(
    localStorage.getItem("alitron_user") || "{}"
);

const displayName = accountUser.name || "ALITRON User";
const displayEmail = accountUser.email || "Free Account";

accountName.textContent = displayName;
popoverName.textContent = displayName;
popoverEmail.textContent = displayEmail;

const firstLetter = displayName.charAt(0).toUpperCase();

accountAvatar.textContent = firstLetter;
popoverAvatar.textContent = firstLetter;


// Open and close popup

accountTrigger.addEventListener("click", function (event) {
    event.stopPropagation();

    accountPopover.classList.toggle("show");
});

document.addEventListener("click", function (event) {
    if (!event.target.closest(".account-menu-container")) {
        accountPopover.classList.remove("show");
    }
});


// Menu buttons

document.querySelectorAll(".popover-item[data-menu]").forEach(function (item) {

    item.addEventListener("click", function () {

        const section = item.dataset.menu;

        accountPopover.classList.remove("show");

        alert(section.charAt(0).toUpperCase() + section.slice(1) +
              " section will be available in a future ALITRON update.");
    });

});


// Logout

const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", async function () {

    const token = localStorage.getItem("alitron_token");

    try {
        await fetch("http://127.0.0.1:8000/api/auth/logout", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                token: token
            })
        });
    } catch (error) {
        console.log("Logout request failed.");
    }

    localStorage.removeItem("alitron_token");
    localStorage.removeItem("alitron_user");

    window.location.href = "../login.html";
});
// ==========================================
