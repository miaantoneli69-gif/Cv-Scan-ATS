const API_URL = "https://cv-scan-ats.onrender.com";
let currentUserId = localStorage.getItem("ats_user_id");

// Generate fake device ID if needed
if (!currentUserId) {
    currentUserId = "USER_" + Math.random().toString(36).substr(2, 9);
    localStorage.setItem("ats_user_id", currentUserId);
}

// DOM Elements
const analyzeBtn = document.getElementById("analyze-btn");
const btnText = document.querySelector(".btn-text");
const loader = document.getElementById("loader");
const errorMsg = document.getElementById("error-message");
const cvTextArea = document.getElementById("cv-text");
const resultsSection = document.getElementById("results-section");

// On load, update credits state
document.addEventListener("DOMContentLoaded", () => {
    // In a real app we would check credits via API first, but for demo:
    document.getElementById("credits-badge").innerText = "Crédits Utilisateur";
});

analyzeBtn.addEventListener("click", async () => {
    const text = cvTextArea.value.trim();
    if (!text) {
        errorMsg.innerText = "Veuillez coller un texte à analyser.";
        return;
    }

    // UI Loading state
    errorMsg.innerText = "";
    btnText.innerText = "Analyse algorithmique en cours...";
    loader.style.display = "block";
    analyzeBtn.disabled = true;
    resultsSection.classList.add("hidden");

    try {
        const response = await fetch(`${API_URL}/analyze`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cvText: text, userId: currentUserId })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || data.error || "Erreur de l'API");
        }

        displayResults(data);

        // Update credits UI
        const badge = document.getElementById("credits-badge");
        if (data.creditsRemaining > 0) {
            badge.innerText = `${data.creditsRemaining} crédit(s) restants`;
            badge.style.color = "#c4b5fd";
        } else {
            badge.innerText = `Analyse Hebd. épuisée`;
            badge.style.color = "#fca5a5"; // red tint
        }

    } catch (error) {
        if (error.message.includes("Quota")) {
            errorMsg.innerHTML = `${error.message} <br> <a href="#pricing-section" style="color: #8b5cf6">Allez voir nos offres de Crédits 👇</a>`;
        } else {
            errorMsg.innerText = "Erreur de connexion au serveur Backend. Assurez-vous d'avoir lancé `node server.js` dans le dossier backend.";
        }
    } finally {
        // Reset Button
        btnText.innerText = "Lancer le scan détaillé";
        loader.style.display = "none";
        analyzeBtn.disabled = false;
    }
});

function displayResults(data) {
    // Reveal section
    resultsSection.classList.remove("hidden");

    // Smooth scroll
    resultsSection.scrollIntoView({ behavior: "smooth" });

    // 1. Score
    const scoreVal = document.getElementById("score-value");
    scoreVal.innerText = 0; // reset
    animateValue(scoreVal, 0, data.score, 1500);

    // Set color based on score
    if (data.score >= 80) {
        scoreVal.style.color = "var(--success)";
    } else if (data.score >= 60) {
        scoreVal.style.color = "var(--warning)";
    } else {
        scoreVal.style.color = "var(--error)";
    }

    document.getElementById("verdict-text").innerText = data.verdict;

    // 2. Errors (Blockers)
    const errorsList = document.getElementById("errors-list");
    errorsList.innerHTML = "";
    data.errors.forEach(err => {
        const li = document.createElement("li");
        li.innerText = err;
        errorsList.appendChild(li);
    });

    // 3. Keywords
    const kwContainer = document.getElementById("keywords-container");
    kwContainer.innerHTML = "";
    data.keywordsToAdd.forEach(kw => {
        const span = document.createElement("span");
        span.className = "tag";
        span.innerText = kw;
        kwContainer.appendChild(span);
    });

    // 4. Revisions
    const revContainer = document.getElementById("revisions-container");
    revContainer.innerHTML = "";
    if (data.revisions.length === 0) {
        revContainer.innerHTML = "<p>Aucune révision majeure nécessaire, bonne structure !</p>";
    } else {
        data.revisions.forEach(rev => {
            revContainer.innerHTML += `
                <div class="revision-item">
                    <h4>Section: ${rev.section}</h4>
                    <p><strong>Problème détecté :</strong> ${rev.problem}</p>
                    <div class="rev-avant"><strong>Avant :</strong> "${rev.avant}"</div>
                    <div class="rev-apres"><strong>Suggestion d'optimisation :</strong> "${rev.apres}"</div>
                    <p><strong>Action ATS :</strong> <small>${rev.pourquoi}</small></p>
                </div>
            `;
        });
    }

    // 5. Layout Advice
    document.getElementById("layout-advice").innerText = data.layoutAdvice;
}

// Function to simulate buying credits
async function buyCredits(amount) {
    if (!confirm(`Confirmez-vous l'achat mocké de ${amount} crédits pour 9.99€ via Stripe ?`)) return;

    try {
        const response = await fetch(`${API_URL}/pay`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: currentUserId, credits: amount })
        });
        const data = await response.json();

        if (data.success) {
            alert("Paiement validé ! " + data.message);
            document.getElementById("credits-badge").innerText = `${data.credits} crédit(s) restants`;
            document.getElementById("credits-badge").style.color = "#c4b5fd";

            // Effacer l'erreur de quota s'il y en avait une
            if (errorMsg.innerHTML.includes("Quota")) {
                errorMsg.innerHTML = "";
            }
        }
    } catch (e) {
        alert("Erreur réseau");
    }
}

// Helper: Animate numbers
function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}
