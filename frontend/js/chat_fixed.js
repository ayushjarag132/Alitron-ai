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

const STORAGE_KEY = "alitron_chat_history_v1";

let chats = loadChats();
let activeChatId = null;
let conversationStarted = false;
let isSending = false;

// ========================================
// SQLITE DATABASE CONNECTION
// ========================================

const API_BASE_URL = "http://127.0.0.1:8000";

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
// CREATE NEW CHAT
// ========================================

function createChat() {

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

        alert("Unable to create a chat. Please check your login and backend.");

        return null;
    }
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

                activeChatId = null;

                if (chats.length > 0) {
                    openChat(chats[0].id);
                } else {
                    createChat();
                }

            } else {
                renderChatHistory();
            }

        });


        // Add elements
        chatRow.appendChild(titleBtn);
        chatRow.appendChild(renameBtn);
        chatRow.appendChild(deleteBtn);

        chatHistoryList.appendChild(chatRow);

    });

}


// ========================================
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

    // Render assistant Markdown safely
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

function openChat(chatId) {

    const chat = chats.find(function (item) {
        return item.id === chatId;
    });

    if (!chat || !chatContent) return;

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
// SAVE MESSAGE TO CURRENT CONVERSATION
// ========================================

async function saveMessage(sender, text) {

    let chat = getActiveChat();

    if (!chat) {
        chat = await createChat();
    }

    if (!chat) return;

    // Save message in SQLite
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

    }

    // Update local chat display
    chat.messages.push({
        sender: sender,
        text: text,
        timestamp: Date.now()
    });

    chat.updatedAt = Date.now();

    if (chat.title === "New Chat" && sender === "user") {
        chat.title = text.trim().slice(0, 36) || "New Chat";
    }

    chats.sort((a, b) => b.updatedAt - a.updatedAt);

    saveChats();
    renderChatHistory();
}

   
    startConversation();

    // Display user message
    addMessage(message, "user");

    // Save user message
    await saveMessage("user", message);
    // Loading message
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

        const reply =
            data.reply ||
            data.response ||
            "No response received.";

        // Display AI response
        if (loadingBubble) {
            loadingBubble.textContent = reply;
        }

        // Save AI response
        await saveMessage("assistant", reply);

    } catch (error) {

        console.error(
            "ALITRON chat error:",
            error
        );

        const errorMessage =
            "Sorry, I couldn't connect to ALITRON's AI backend. Please check that FastAPI and Ollama are running.";

        if (loadingBubble) {
            loadingBubble.textContent = errorMessage;
        }

       await saveMessage(
    "assistant",
    errorMessage
);

    }

    isSending = false;

    if (messageInput) {
        messageInput.disabled = false;
        messageInput.focus();
    }

    if (sendButton) {
        sendButton.disabled = false;
    }

    if (chatContent) {
        chatContent.scrollTop =
            chatContent.scrollHeight;
    }




// ========================================
// HANDLE SEND BUTTON
// ========================================

if (chatForm && messageInput) {

    chatForm.addEventListener(
        "submit",
        function (event) {

            event.preventDefault();

            const message = messageInput.value.trim();

            if (!message || isSending) {
                return;
            }

            messageInput.value = "";

            sendMessage(message);

        }
    );

}


// ========================================
// ENTER TO SEND
// SHIFT + ENTER FOR NEW LINE
// ========================================

if (messageInput && chatForm) {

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

}


// ========================================
// NEW CHAT BUTTON
// ========================================

if (newChatBtn) {

    newChatBtn.addEventListener(
        "click",
        function () {

            createChat();

        }
    );

}


// ========================================
// SUGGESTION CARDS
// ========================================

document.querySelectorAll(
    ".suggestion-card"
).forEach(function (card) {

    card.addEventListener(
        "click",
        function () {

            const suggestion =
                card.querySelector("strong")?.textContent;

            if (suggestion && messageInput) {

                messageInput.value = suggestion;

                messageInput.focus();

            }

        }
    );

});


// ========================================
// RESTORE PREVIOUS CHATS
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


    // Bottom-left account section

    if (accountName) {
        accountName.textContent = displayName;
    }

    if (accountAvatar) {
        accountAvatar.textContent = firstLetter;
    }


    // Popup information

    if (popoverName) {
        popoverName.textContent = displayName;
    }

    if (popoverAvatar) {
        popoverAvatar.textContent = firstLetter;
    }

    if (popoverEmail) {
        popoverEmail.textContent = displayEmail;
    }


    // Existing user display element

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

    accountTrigger.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();

            accountPopover.classList.toggle("show");

        }
    );


    // Close when clicking outside

    document.addEventListener(
        "click",
        function (event) {

            if (
                !accountPopover.contains(event.target) &&
                !accountTrigger.contains(event.target)
            ) {

                accountPopover.classList.remove("show");

            }

        }
    );


    // Close with Escape

    document.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Escape") {

                accountPopover.classList.remove("show");

            }

        }
    );

}


// ========================================
// ACCOUNT MENU BUTTONS
// ========================================

document.querySelectorAll(
    ".popover-item[data-menu]"
).forEach(function (item) {

    item.addEventListener(
        "click",
        function () {

            const section = item.dataset.menu;

            if (accountPopover) {
                accountPopover.classList.remove("show");
            }

            alert(
                section.charAt(0).toUpperCase() +
                section.slice(1) +
                " section will be available in a future ALITRON update."
            );

        }
    );

});


// ========================================
// LOGOUT
// ========================================

if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        async function () {

            const token =
                localStorage.getItem("alitron_token");

            try {

                await fetch(
                    "http://127.0.0.1:8000/api/auth/logout",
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

        }
    );

}


// ========================================
// INITIALIZE ACCOUNT
// ========================================

loadAccountInformation();

console.log("ALITRON Account Menu is ready!");