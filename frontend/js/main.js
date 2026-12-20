// ===================================
// ALITRON AI - MAIN JAVASCRIPT
// ===================================


// DARK / LIGHT THEME

const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("alitron-theme");

if (savedTheme === "light") {
    document.body.classList.add("light-theme");
    themeToggle.textContent = "☾";
}

themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("light-theme");

    const isLight = document.body.classList.contains("light-theme");

    themeToggle.textContent = isLight ? "☾" : "☀";

    localStorage.setItem(
        "alitron-theme",
        isLight ? "light" : "dark"
    );

});


// HERO TEXT ANIMATION

const changingWord = document.getElementById("changingWord");

const words = [
    "Limits.",
    "Ideas.",
    "Creativity.",
    "Possibilities."
];

let wordIndex = 0;

function changeHeroWord() {

    changingWord.classList.add("word-changing");

    setTimeout(() => {

        wordIndex = (wordIndex + 1) % words.length;

        changingWord.textContent = words[wordIndex];

        changingWord.classList.remove("word-changing");

    }, 350);

}

setInterval(changeHeroWord, 2600);


// SCROLL REVEAL ANIMATION

const revealElements = document.querySelectorAll(".reveal");

const observer = new IntersectionObserver(

    (entries) => {

        entries.forEach((entry) => {

            if (entry.isIntersecting) {

                entry.target.classList.add("active");

                observer.unobserve(entry.target);

            }

        });

    },

    {
        threshold: 0.12
    }

);

revealElements.forEach((element) => {

    observer.observe(element);

});


// MOBILE NAVIGATION

const menuToggle = document.getElementById("menuToggle");

const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {

    navLinks.classList.toggle("open");

    menuToggle.textContent =
        navLinks.classList.contains("open") ? "✕" : "☰";

});


// CLOSE MOBILE MENU AFTER CLICKING A LINK

document.querySelectorAll(".nav-links a").forEach((link) => {

    link.addEventListener("click", () => {

        navLinks.classList.remove("open");

        menuToggle.textContent = "☰";

    });

});


// CURRENT YEAR

document.getElementById("year").textContent =
    new Date().getFullYear();


// PAGE LOADED

console.log("ALITRON AI landing page initialized successfully.");