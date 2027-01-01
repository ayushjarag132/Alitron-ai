// ========================================
// ALITRON AI - CHAT WORKSPACE
// Chat History + AI + Account Popup
// ========================================


// ========================================
// DOM ELEMENTS
// ========================================

const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatContent = document.getElementById("chatContent");
const welcomeScreen = document.getElementById("welcomeScreen");
const newChatBtn = document.getElementById("newChatBtn");
const chatHistoryList = document.getElementById("chatHistoryList");
const sendButton = document.getElementById("sendBtn");

const STORAGE_KEY = "alitron_chat_history_v1";

let chats = loadChats();
let activeChatId = null;
let conversationStarted = false;
let isSending = false;


// ========================================
// SQLITE DATABASE CONNECTION
// ========================================

const API_BASE_URL = window.ALITRON_API_BASE_URL;

function getAuthToken() {
    return localStorage.getItem("alitron_token");
}

async function databaseRequest(endpoint, data = {}) {

    const token = getAuthToken();

    if (!token) {
        throw new Error("Please log in to access chat history.");
    }

    const response = await fetch(
        API_BASE_URL + endpoint,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                ...data,
                token: token
            })
        }
    );

    if (!response.ok) {
        throw new Error("Database request failed: " + response.status);
    }

    return await response.json();
}


// ========================================
// LOAD AND SAVE CHAT HISTORY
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
// LOAD CHATS FROM SQLITE
// ========================================
async function loadChatsFromDatabase() {

    try {

        const data = await databaseRequest("/api/chats/list");

        const databaseChats = (data.chats || []).map(function (chat) {

            return {
                id: chat.id,
                title: chat.title || "New Chat",
                messages: [],
                updatedAt: (chat.updated_at || 0) * 1000
            };

        });

        // Retrieve previously backed-up browser chats
        const localBackup = JSON.parse(
            localStorage.getItem("alitron_local_history_backup_v1") || "[]"
        );

        // Keep local chats that are not already represented in SQLite
        const databaseIds = new Set(
            databaseChats.map(chat => String(chat.id))
        );

        const preservedLocalChats = localBackup.filter(function (chat) {
            return !databaseIds.has(String(chat.id));
        });

        // Combine both histories
        chats = [...databaseChats, ...preservedLocalChats];

        // Most recently updated chats appear first
        chats.sort(function (a, b) {
            return (b.updatedAt || 0) - (a.updatedAt || 0);
        });

        saveChats();

        renderChatHistory();

        if (chats.length > 0) {

            await openChat(chats[0].id);

        } else {

            activeChatId = null;
            showWelcome();

        }

        console.log("ALITRON: Chat history loaded successfully.");
        console.log("SQLite chats:", databaseChats.length);
        console.log("Recovered local chats:", preservedLocalChats.length);

    } catch (error) {

        console.error("Unable to load SQLite chat history:", error);

        // Preserve existing local conversations
        renderChatHistory();

        console.warn("Using locally stored chat history.");

    }

}

// ========================================
// CREATE NEW CHAT
// ========================================

async function createChat() {

    try {

        const data = await databaseRequest(
            "/api/chats/create",
            {
                title: "New Chat"
            }
        );

        const chat = {

            id: data.chat_id,
            title: data.title || "New Chat",
            messages: [],
            updatedAt: Date.now()

        };

        chats.unshift(chat);

        activeChatId = chat.id;

        saveChats();

        renderChatHistory();

        showWelcome();

        return chat;

    } catch (error) {

        console.error("SQLite chat creation failed:", error);

        alert(
            "Unable to create a chat. Please check your login and backend."
        );

        return null;

    }

}


// ========================================
// GET ACTIVE CHAT
// ========================================

function getActiveChat() {

    return chats.find(function (chat) {

        return chat.id === activeChatId;

    });

}


// ========================================
// RENDER CHAT HISTORY
// ========================================

function renderChatHistory() {

    if (!chatHistoryList) return;

    chatHistoryList.innerHTML = "";

    chats.forEach(function (chat) {

        const chatRow = document.createElement("div");

        chatRow.className = "chat-history-row";


        // Chat title

        const titleBtn = document.createElement("button");

        titleBtn.className = "chat-history-item";

        titleBtn.textContent = chat.title || "New chat";

        titleBtn.title = chat.title || "New chat";

        if (chat.id === activeChatId) {

            titleBtn.classList.add("active");

        }

        titleBtn.addEventListener("click", function () {

            openChat(chat.id);

        });


        // Rename button

        const renameBtn = document.createElement("button");

        renameBtn.className =
            "chat-action-btn rename-chat-btn";

        renameBtn.textContent = "✏️";

        renameBtn.title = "Rename Chat";

        renameBtn.addEventListener("click", function (event) {

            event.stopPropagation();

            const newTitle = prompt(
                "Enter new chat title:",
                chat.title
            );

            if (newTitle === null || !newTitle.trim()) {
                return;
            }

            chat.title = newTitle.trim().substring(0, 60);

            chat.updatedAt = Date.now();

            saveChats();

            renderChatHistory();

        });


        // Delete button

        const deleteBtn = document.createElement("button");

        deleteBtn.className =
            "chat-action-btn delete-chat-btn";

        deleteBtn.textContent = "🗑️";

        deleteBtn.title = "Delete Chat";

        deleteBtn.addEventListener("click", async function (event) {

            event.stopPropagation();

            const confirmDelete = confirm(
                "Delete this conversation permanently?"
            );

            if (!confirmDelete) return;

            try {

                await databaseRequest(
                    `/api/chats/${chat.id}/delete`
                );

            } catch (error) {

                console.error("Chat deletion failed:", error);

                alert("Unable to delete this chat from SQLite.");

                return;

            }

            chats = chats.filter(function (item) {

                return item.id !== chat.id;

            });

            saveChats();

            if (activeChatId === chat.id) {

                activeChatId = null;

                if (chats.length > 0) {

                    await openChat(chats[0].id);

                } else {

                    showWelcome();

                }

            } else {

                renderChatHistory();

            }

        });


        chatRow.appendChild(titleBtn);

        chatRow.appendChild(renameBtn);

        chatRow.appendChild(deleteBtn);

        chatHistoryList.appendChild(chatRow);

    });

}// ========================================
// SHOW WELCOME SCREEN
// ========================================

function showWelcome() {

    if (!chatContent) return;

    chatContent.innerHTML = "";

    if (welcomeScreen) {

        chatContent.appendChild(welcomeScreen);
        welcomeScreen.style.display = "block";

    }

    conversationStarted = false;

}


// ========================================
// START CONVERSATION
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
// ADD MESSAGE TO CHAT SCREEN
// ========================================

function addMessage(text, sender) {

    if (!chatContent) return null;

    const messageWrapper = document.createElement("div");

    messageWrapper.className =
        `message-wrapper ${sender}-message`;

    const messageBubble = document.createElement("div");

    messageBubble.className = "message-bubble";

    if (
        sender === "assistant" &&
        typeof marked !== "undefined" &&
        typeof DOMPurify !== "undefined"
    ) {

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
// OPEN PREVIOUS CONVERSATION
// ========================================
async function openChat(chatId) {

    const chat = chats.find(function (item) {
        return String(item.id) === String(chatId);
    });

    if (!chat || !chatContent) return;

    activeChatId = chatId;

    chatContent.innerHTML = "";

    conversationStarted = false;

    renderChatHistory();

    // Display locally stored messages immediately
    if (chat.messages && chat.messages.length > 0) {

        startConversation();

        chat.messages.forEach(function (message) {

            addMessage(message.text, message.sender);

        });

    } else {

        showWelcome();

    }

    // Local-only chats have no SQLite record
    if (typeof chat.id === "string" && !/^\d+$/.test(chat.id)) {
        return;
    }

    // Load messages from SQLite for database chats
    try {

        const data = await databaseRequest(
            `/api/chats/${chatId}/messages/list`
        );

        if (activeChatId !== chatId) return;

        chat.messages = (data.messages || []).map(function (message) {

            return {
                sender: message.role,
                text: message.content,
                timestamp: message.created_at * 1000
            };

        });

        chatContent.innerHTML = "";

        if (chat.messages.length === 0) {

            showWelcome();

        } else {

            startConversation();

            chat.messages.forEach(function (message) {

                addMessage(message.text, message.sender);

            });

        }

        saveChats();

    } catch (error) {

        console.error("Unable to load SQLite conversation:", error);

        // Keep the locally available messages visible.

    }

}


// ========================================
// SAVE MESSAGE TO CURRENT CONVERSATION
// ========================================

async function saveMessage(sender, text) {

    let chat = getActiveChat();

    if (!chat) {
        chat = await createChat();
    }

    if (!chat) return;

    // SQLite-created chats have numeric IDs.
    // Older browser-only chats have string IDs.
    const isDatabaseChat = Number.isInteger(chat.id);

    // Save to SQLite only for database-created chats
    if (isDatabaseChat) {

        try {

            await databaseRequest(
                `/api/chats/${chat.id}/messages`,
                {
                    role: sender === "user" ? "user" : "assistant",
                    content: text
                }
            );

        } catch (error) {

            console.error("SQLite message save failed:", error);

            throw error;

        }

    }

    // Save message locally for both types of chats
    chat.messages = chat.messages || [];

    chat.messages.push({

        sender: sender,
        text: text,
        timestamp: Date.now()

    });

    chat.updatedAt = Date.now();

    if (sender === "user" && chat.title === "New Chat") {
        chat.title = text.trim().slice(0, 50) || "New Chat";
    }

    chats.sort(function (a, b) {
        return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    saveChats();

    renderChatHistory();

}

// ========================================
// SEND MESSAGE TO AI BACKEND
// ========================================

async function sendMessage(message) {

    if (isSending || !message || !message.trim()) {
        return;
    }

    if (!activeChatId || !getActiveChat()) {

        const newChat = await createChat();

        if (!newChat) return;

    }

    isSending = true;

    if (messageInput) messageInput.disabled = true;

    if (sendButton) sendButton.disabled = true;

    startConversation();

    addMessage(message, "user");

    let loadingBubble = null;

    try {

        await saveMessage("user", message);

        loadingBubble = addMessage(
            "ALITRON is thinking...",
            "assistant"
        );

        const response = await fetch(
            API_BASE_URL + "/api/chat",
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
    let errorDetail = "Backend error: " + response.status;

   try {

    const response = await fetch(
        `${API_BASE_URL}/api/chat`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                message: message
            })
        }
    );

    if (!response.ok) {

        let errorDetail = "Backend error: " + response.status;

        try {
            const errorData = await response.json();
            errorDetail = errorData.detail || errorDetail;
        } catch (e) {
            console.error("Could not read error response:", e);
        }

        throw new Error(errorDetail);
    }

    const data = await response.json();

    const reply =
        data.reply ||
        data.response ||
        "No response received.";

    if (loadingBubble) {
        loadingBubble.textContent = reply;
    }

    await saveMessage("assistant", reply);

} catch (error) {

    console.error("ALITRON chat error:", error);

    const errorMessage =
        "ALITRON AI: " + error.message;

    if (loadingBubble) {
        loadingBubble.textContent = errorMessage;
    } else {
        addMessage(errorMessage, "assistant");
    }

} finally {

    isSending = false;

    if (messageInput) {
        messageInput.disabled = false;
        messageInput.focus();
    }

    if (sendButton) {
        sendButton.disabled = false;
    }

    if (chatContent) {
        chatContent.scrollTop = chatContent.scrollHeight;
    }

}// ========================================
// HANDLE SEND BUTTON
// ========================================

if (chatForm && messageInput) {

    chatForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const message = messageInput.value.trim();

        if (!message || isSending) return;

        messageInput.value = "";

        sendMessage(message);

    });

}


// ========================================
// ENTER TO SEND
// SHIFT + ENTER FOR NEW LINE
// ========================================

if (messageInput && chatForm) {

    messageInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter" && !event.shiftKey) {

            event.preventDefault();

            chatForm.requestSubmit();

        }

    });

}


// ========================================
// NEW CHAT BUTTON
// ========================================

if (newChatBtn) {

    newChatBtn.addEventListener("click", async function () {

        await createChat();

    });

}


// ========================================
// SUGGESTION CARDS
// ========================================

document.querySelectorAll(".suggestion-card").forEach(function (card) {

    card.addEventListener("click", function () {

        const suggestion =
            card.querySelector("strong")?.textContent;

        if (suggestion && messageInput) {

            messageInput.value = suggestion;

            messageInput.focus();

        }

    });

});


// ========================================
// RESTORE CHATS FROM SQLITE
// ========================================

loadChatsFromDatabase();

console.log("ALITRON SQLite Chat History is ready!");


// ========================================
// ALITRON USER ACCOUNT & POPUP
// ========================================

const accountTrigger =
    document.getElementById("accountTrigger");

const accountPopover =
    document.getElementById("accountPopover");

const accountName =
    document.getElementById("accountName");

const accountAvatar =
    document.getElementById("accountAvatar");

const popoverName =
    document.getElementById("popoverName");

const popoverAvatar =
    document.getElementById("popoverAvatar");

const popoverEmail =
    document.getElementById("popoverEmail");

const logoutBtn =
    document.getElementById("logoutBtn");

const loggedInUser =
    document.getElementById("loggedInUser");


// ========================================
// LOAD USER INFORMATION
// ========================================

function loadAccountInformation() {

    let userData = {};

    try {

        userData = JSON.parse(
            localStorage.getItem("alitron_user") || "{}"
        );

    } catch (error) {

        console.error(
            "Unable to load account information:",
            error
        );

    }

    const displayName =
        userData.name ||
        userData.full_name ||
        userData.username ||
        "Ayush J.";

    const displayEmail =
        userData.email ||
        "Personal Workspace";

    const firstLetter =
        displayName.charAt(0).toUpperCase();

    if (accountName) {
        accountName.textContent = displayName;
    }

    if (accountAvatar) {
        accountAvatar.textContent = firstLetter;
    }

    if (popoverName) {
        popoverName.textContent = displayName;
    }

    if (popoverAvatar) {
        popoverAvatar.textContent = firstLetter;
    }

    if (popoverEmail) {
        popoverEmail.textContent = displayEmail;
    }

    if (loggedInUser) {

        loggedInUser.textContent =
            userData.name ||
            userData.email ||
            "ALITRON User";

    }

}


// ========================================
// OPEN AND CLOSE ACCOUNT POPUP
// ========================================

if (accountTrigger && accountPopover) {

    accountTrigger.addEventListener("click", function (event) {

        event.stopPropagation();

        accountPopover.classList.toggle("show");

    });

    document.addEventListener("click", function (event) {

        if (
            !accountPopover.contains(event.target) &&
            !accountTrigger.contains(event.target)
        ) {

            accountPopover.classList.remove("show");

        }

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            accountPopover.classList.remove("show");

        }

    });

}


// ========================================
// ACCOUNT MENU BUTTONS
// ========================================

document.querySelectorAll(
    ".popover-item[data-menu]"
).forEach(function (item) {

    item.addEventListener("click", function () {

        const section = item.dataset.menu;

        if (accountPopover) {
            accountPopover.classList.remove("show");
        }

        alert(
            section.charAt(0).toUpperCase() +
            section.slice(1) +
            " section will be available in a future ALITRON update."
        );

    });

});


// ========================================
// LOGOUT
// ========================================

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function () {

        const token =
            localStorage.getItem("alitron_token");

        try {

            await fetch(
                API_BASE_URL + "/api/auth/logout",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        token: token
                    })
                }
            );

        } catch (error) {

            console.error(
                "Logout request failed:",
                error
            );

        }

        localStorage.removeItem("alitron_token");

        localStorage.removeItem("alitron_user");

        window.location.href = "../login.html";

    });

}


// ========================================
// INITIALIZE ACCOUNT
// ========================================

loadAccountInformation();

console.log("ALITRON Account Menu is ready!");