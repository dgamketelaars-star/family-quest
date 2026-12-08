// Project settings come from config.js (see config.example.js).
const { supabaseUrl: SUPABASE_URL, supabaseKey: SUPABASE_KEY } = self.APP_CONFIG;

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

// Players come from family.config.js.
const PLAYERS = window.FAMILY_PLAYERS;
const playerKeys = PLAYERS.map((p) => p.key);
const playerNames = PLAYERS.map((p) => p.name);

const playersState = Object.fromEntries(
  PLAYERS.map((p) => [p.key, { name: p.name, coins: 0, streak: 0, total: 0, lastActive: null }])
);

function zeroPerPlayer() {
  return Object.fromEntries(playerKeys.map((key) => [key, 0]));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Builds the parts of the page that list every player: profile cards,
// player dropdowns and answer inputs.
function renderPlayerSections() {
  const grid = document.querySelector(".profiles-grid");
  if (grid) {
    grid.innerHTML = PLAYERS.map((p, index) => `
        <div class="profile-card" id="card-${p.key}">
          <div class="rank-badge" id="${p.key}Rank">#${index + 1}</div>
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="profile-image" />
          <h3>${escapeHtml(p.name)}</h3>
          <p class="coin-score"><span id="${p.key}Coins">0</span> coins</p>
          <p class="mini-stat">🔥 Streak: <span id="${p.key}Streak">0</span></p>
          <p class="mini-stat">📊 Total: <span id="${p.key}Total">0</span></p>
          <button onclick="addCoins('${p.key}', 1, 'bonus')">+1 Bonus Coin</button>
        </div>`).join("");
  }

  const options = PLAYERS.map((p) => `<option value="${p.key}">${escapeHtml(p.name)}</option>`).join("");
  document.querySelectorAll("select.player-select").forEach((select) => {
    select.innerHTML = options;
  });

  const answers = document.querySelector(".answer-grid");
  if (answers) {
    answers.innerHTML = PLAYERS.map((p) => `
        <div class="answer-box">
          <label for="${p.key}Answer">${escapeHtml(p.name)}</label>
          <input type="text" id="${p.key}Answer" placeholder="Type answer..." />
        </div>`).join("");
  }
}

renderPlayerSections();

const questions = [
  "What was the best moment of your day?",
  "What made you laugh today?",
  "If today had a title like a movie, what would it be?",
  "What is one small thing that made today better?",
  "If you could teleport somewhere right now, where would you go?",
  "What is your dream breakfast?",
  "If you could have any animal as a pet, what would it be?",
  "What is one thing you are looking forward to tomorrow?",
  "If you had a superpower for one day, what would it be?",
  "What is your favorite thing about our family?",
  "What would you buy first if you won €100?",
  "What would your perfect weekend look like?",
  "If you could meet any person in history, who would it be?",
  "What is your favorite place in the world?",
  "What makes you feel calm?",
  "If you could learn one new skill instantly, what would it be?",
  "What is the funniest thing that happened this week?",
  "If you could invent something, what would it do?",
  "What food could you eat every day forever?",
  "What is something small that makes you really happy?",
  "If today was a game level, how hard was it from 1–10?",
  "What is something you are proud of this week?",
  "If our family had a mascot, what would it be?",
  "What would your dream bedroom look like?",
  "If we could live anywhere for one year, where would it be?",
  "What is something kind someone did for you recently?",
  "What is one thing you would like to do together as a family soon?",
  "What would your perfect holiday day look like?",
  "What is one thing that always makes you smile?",
  "If we had a family superpower, what should it be?"
];

const challenges = [
  "Everyone must give one compliment to another family member.",
  "Do a 20-second silly dance together.",
  "The quietest person must tell a joke.",
  "Everyone must speak with a funny accent for 1 minute.",
  "Make the funniest family selfie possible.",
  "The youngest chooses the next song.",
  "Everyone says one thing they appreciate today.",
  "Do 10 jumping jacks together.",
  "Someone must imitate another family member.",
  "Everyone must make a funny face.",
  "The tallest person must tell a short story.",
  "Invent a new family rule for today.",
  "Everyone must say their favorite food loudly.",
  "The person with the most coins must do a mini dance.",
  "Pretend you are a TV presenter for 30 seconds.",
  "Everyone must say something kind to the person on their left.",
  "Make a 3-person statue pose for 10 seconds.",
  "Someone must invent a new word.",
  "The person with the least coins chooses tomorrow’s dessert.",
  "Everyone must clap a rhythm and copy each other.",
  "Take a funny team photo.",
  "Do your best robot walk across the room.",
  "The loudest person must whisper for one minute.",
  "Everyone must say one good thing about today.",
  "Group hug challenge."
];

const randomMissions = [
  "Let someone else choose the music for 10 minutes.",
  "Do a dramatic movie trailer voice for one minute.",
  "Make the weirdest family selfie possible.",
  "Everyone says one nice thing about the person on their right.",
  "Invent a new family holiday.",
  "Talk like a robot for one minute.",
  "The youngest chooses a dance move for everyone.",
  "Pretend the floor is lava for 20 seconds.",
  "Make up a superhero name for each family member.",
  "Do your best game show host voice.",
  "Build a tiny tower from random objects.",
  "Everyone must make an animal sound."
];

let dailyState = {
  date: "",
  question: "",
  challenge: "",
  randomMission: ""
};

let dailyLimits = {
  date: "",
  hugs: zeroPerPlayer(),
  compliments: zeroPerPlayer()
};

let lastWeeklyWinner = null;
let audioContext = null;

function getTodayKey() {
  return new Date().toISOString().split("T")[0];
}

function getCurrentWeekKey() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now - start;
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay) + 1;
  const week = Math.ceil(dayOfYear / 7);
  return `${now.getFullYear()}-W${week}`;
}

function setDate() {
  const el = document.getElementById("dateText");
  if (!el) return;
  const now = new Date();
  const options = { year: "numeric", month: "long", day: "numeric" };
  el.innerText = `Date: ${now.toLocaleDateString("en-US", options)}`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function rowNameToKey(name) {
  const lower = String(name ?? "").toLowerCase();
  return PLAYERS.find((p) => p.name.toLowerCase() === lower)?.key;
}

function getRandomQuestion() {
  return questions[Math.floor(Math.random() * questions.length)];
}

function getRandomChallenge() {
  return challenges[Math.floor(Math.random() * challenges.length)];
}

function getRandomMission() {
  return randomMissions[Math.floor(Math.random() * randomMissions.length)];
}

function saveDailyLimits() {
  localStorage.setItem("familyQuestDailyLimits", JSON.stringify(dailyLimits));
}

function loadDailyLimits() {
  const today = getTodayKey();
  const saved = localStorage.getItem("familyQuestDailyLimits");

  if (saved) {
    dailyLimits = JSON.parse(saved);
  }

  if (dailyLimits.date !== today) {
    dailyLimits = {
      date: today,
      hugs: zeroPerPlayer(),
      compliments: zeroPerPlayer()
    };
    saveDailyLimits();
  }

  // Limits saved before the player list changed may miss a player.
  ["hugs", "compliments"].forEach((kind) => {
    dailyLimits[kind] = { ...zeroPerPlayer(), ...(dailyLimits[kind] || {}) };
  });
}

function getSortedPlayers() {
  return Object.entries(playersState)
    .map(([key, value], order) => ({
      key,
      name: value.name,
      coins: value.coins,
      streak: value.streak,
      total: value.total,
      order: order + 1
    }))
    .sort((a, b) => {
      if (b.coins !== a.coins) return b.coins - a.coins;
      return a.order - b.order;
    });
}

function showToast(message, type = "default") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.className = `toast show ${type}`;

  clearTimeout(window.toastTimeout);
  window.toastTimeout = setTimeout(() => {
    toast.className = "toast";
  }, 2600);
}

function showCoinAnimation(amount) {
  const el = document.getElementById("coinAnimation");
  if (!el) return;

  el.textContent = `+${amount} 🪙`;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");

  clearTimeout(window.coinAnimTimeout);
  window.coinAnimTimeout = setTimeout(() => {
    el.classList.remove("show");
  }, 1200);
}

async function ensureAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!audioContext) {
    audioContext = new AudioCtx();
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  return audioContext;
}

async function playCoinSound() {
  const ctx = await ensureAudio();
  if (!ctx) return;

  console.log("audio state:", ctx.state);

  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(880, ctx.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.08);

  gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.18);
}

function updatePlayerFromRow(row) {
  const key = rowNameToKey(row.name);
  if (!key || !playersState[key]) return;

  playersState[key].coins = row.coins ?? 0;
  playersState[key].streak = row.streak ?? 0;
  playersState[key].total = row.total_coins ?? 0;
  playersState[key].lastActive = row.last_active_date ?? null;
}

function updateDisplay() {
  playerKeys.forEach((key) => {
    const state = playersState[key];

    const coinsEl = document.getElementById(`${key}Coins`);
    const streakEl = document.getElementById(`${key}Streak`);
    const totalEl = document.getElementById(`${key}Total`);

    if (coinsEl) coinsEl.innerText = state.coins;
    if (streakEl) streakEl.innerText = state.streak;
    if (totalEl) totalEl.innerText = state.total;
  });

  const sorted = getSortedPlayers();

  playerKeys.forEach((key) => {
    const card = document.getElementById(`card-${key}`);
    const rank = document.getElementById(`${key}Rank`);
    if (card) card.classList.remove("winner-card");
    if (rank) rank.innerText = "";
  });

  sorted.forEach((player, index) => {
    const rank = document.getElementById(`${player.key}Rank`);
    if (rank) rank.innerText = `#${index + 1}`;
  });

  const winnerCard = document.getElementById(`card-${sorted[0].key}`);
  if (winnerCard) winnerCard.classList.add("winner-card");

  const questionText = document.getElementById("questionText");
  const challengeText = document.getElementById("challengeText");
  const randomMissionText = document.getElementById("randomMissionText");

  if (questionText) questionText.innerText = dailyState.question;
  if (challengeText) challengeText.innerText = dailyState.challenge;
  if (randomMissionText) randomMissionText.innerText = dailyState.randomMission;

  renderPodium(sorted);
  renderWeeklyWinner();
  renderStats(sorted);
}

function renderPodium(sorted) {
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];

  const setPodium = (prefix, player) => {
    const nameEl = document.getElementById(`${prefix}Name`);
    const coinsEl = document.getElementById(`${prefix}Coins`);

    if (!nameEl || !coinsEl) return;

    if (player) {
      nameEl.innerText = player.name;
      coinsEl.innerText = `${player.coins} coins`;
    } else {
      nameEl.innerText = "-";
      coinsEl.innerText = "0 coins";
    }
  };

  setPodium("podiumFirst", first);
  setPodium("podiumSecond", second);
  setPodium("podiumThird", third);
}

function renderWeeklyWinner() {
  const nameEl = document.getElementById("weeklyWinnerName");
  const coinsEl = document.getElementById("weeklyWinnerCoins");
  const weekEl = document.getElementById("weeklyWinnerWeek");

  if (!nameEl || !coinsEl || !weekEl) return;

  if (!lastWeeklyWinner) {
    nameEl.innerText = "No winner yet";
    coinsEl.innerText = "0 coins";
    weekEl.innerText = "Week -";
    return;
  }

  nameEl.innerText = lastWeeklyWinner.winner_name;
  coinsEl.innerText = `${lastWeeklyWinner.winner_coins} coins`;
  weekEl.innerText = lastWeeklyWinner.week_key;
}

function renderStats() {
  const teamCurrentCoins = document.getElementById("teamCurrentCoins");
  const teamTotalCoins = document.getElementById("teamTotalCoins");
  const bestStreak = document.getElementById("bestStreak");
  const mostCoinsPlayer = document.getElementById("mostCoinsPlayer");

  const currentCoins = playerKeys.reduce((sum, key) => sum + playersState[key].coins, 0);
  const totalCoins = playerKeys.reduce((sum, key) => sum + playersState[key].total, 0);

  let maxStreak = 0;
  let topLifetime = "-";
  let topLifetimeCoins = -1;

  playerKeys.forEach((key) => {
    if (playersState[key].streak > maxStreak) {
      maxStreak = playersState[key].streak;
    }

    if (playersState[key].total > topLifetimeCoins) {
      topLifetimeCoins = playersState[key].total;
      topLifetime = playersState[key].name;
    }
  });

  if (teamCurrentCoins) teamCurrentCoins.innerText = currentCoins;
  if (teamTotalCoins) teamTotalCoins.innerText = totalCoins;
  if (bestStreak) bestStreak.innerText = maxStreak;
  if (mostCoinsPlayer) mostCoinsPlayer.innerText = topLifetime;
}

async function loadPlayersFromSupabase() {
  const { data, error } = await db
    .from("players")
    .select("name, coins, streak, total_coins, last_active_date");

  if (error) {
    console.error("Error loading players:", error);
    return;
  }

  data.forEach(updatePlayerFromRow);
  updateDisplay();
}

async function loadLatestWeeklyWinner() {
  const { data, error } = await db
    .from("weekly_winners")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Error loading weekly winner:", error);
    return;
  }

  lastWeeklyWinner = data || null;
  renderWeeklyWinner();
}

async function loadCoinHistory() {
  const { data, error } = await db
    .from("coin_events")
    .select("player_name, amount, event_type, created_at")
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) {
    console.error("Error loading coin history:", error);
    return;
  }

  const list = document.getElementById("coinHistoryList");
  if (!list) return;

  if (!data.length) {
    list.innerHTML = `<div class="coin-history-item"><span>No history yet</span></div>`;
    return;
  }

  list.innerHTML = data.map((item) => {
    const time = new Date(item.created_at).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    return `
      <div class="coin-history-item">
        <span class="coin-history-main">🪙 ${escapeHtml(item.player_name)} +${escapeHtml(item.amount)}</span>
        <span class="coin-history-time">${time}</span>
      </div>
    `;
  }).join("");
}

async function weeklyResetCheck() {
  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours();
  const currentWeekKey = getCurrentWeekKey();
  const lastResetWeek = localStorage.getItem("familyQuestLastResetWeek");

  if (day === 0 && hour >= 20 && lastResetWeek !== currentWeekKey) {
    const sorted = getSortedPlayers();
    const winner = sorted[0];

    if (winner) {
      const { error: winnerError } = await db
        .from("weekly_winners")
        .upsert({
          week_key: currentWeekKey,
          winner_name: winner.name,
          winner_coins: winner.coins
        });

      if (winnerError) {
        console.error("Error saving weekly winner:", winnerError);
      }
    }

    const { error } = await db
      .from("players")
      .update({ coins: 0 })
      .in("name", playerNames);

    if (!error) {
      localStorage.setItem("familyQuestLastResetWeek", currentWeekKey);
      showToast("🏁 Weekly reset! New week, new game!", "success");
      await loadPlayersFromSupabase();
      await loadLatestWeeklyWinner();
    } else {
      console.error("Weekly reset failed:", error);
    }
  }
}

async function loadOrCreateTodayGameState() {
  const todayKey = getTodayKey();

  const { data, error } = await db
    .from("game_state")
    .select("*")
    .eq("date_key", todayKey)
    .maybeSingle();

  if (error) {
    console.error("Error loading game state:", error);
    return;
  }

  if (data) {
    dailyState = {
      date: data.date_key,
      question: data.question,
      challenge: data.challenge,
      randomMission: data.random_mission
    };
  } else {
    const newState = {
      date_key: todayKey,
      question: getRandomQuestion(),
      challenge: getRandomChallenge(),
      random_mission: getRandomMission()
    };

    const { error: insertError } = await db.from("game_state").insert(newState);

    if (insertError) {
      console.error("Error creating game state:", insertError);
      return;
    }

    dailyState = {
      date: newState.date_key,
      question: newState.question,
      challenge: newState.challenge,
      randomMission: newState.random_mission
    };
  }

  updateDisplay();
}

async function updateGameStateField(field, value) {
  const todayKey = getTodayKey();
  const updatePayload = {};
  updatePayload[field] = value;
  updatePayload.updated_at = new Date().toISOString();
  updatePayload.updated_at = new Date().toISOString();
  updatePayload.updated_by = "app"; // later kun je naam meegeven

  const { error } = await db
    .from("game_state")
    .update(updatePayload)
    .eq("date_key", todayKey);

  if (error) {
    console.error("Error updating game state:", error);
  }
}

function subscribeToGameStateChanges() {
  db
    .channel("game-state-live")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "game_state"
      },
      (payload) => {
        const row = payload.new;
        if (!row || row.date_key !== getTodayKey()) return;

        dailyState = {
          date: row.date_key,
          question: row.question,
          challenge: row.challenge,
          randomMission: row.random_mission
        };

        updateDisplay();
      }
    )
    .subscribe();
}

function getNextStreak(lastActiveDate) {
  const today = getTodayKey();

  if (!lastActiveDate) return 1;
  if (lastActiveDate === today) return null;

  const last = new Date(lastActiveDate);
  const now = new Date(today);
  const diffMs = now - last;
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return "increment";
  return 1;
}

async function addCoins(person, amount, eventType = "coin") {
  const player = playersState[person];
  if (!player) return;

  let nextStreak = player.streak;
  const streakResult = getNextStreak(player.lastActive);
  const today = getTodayKey();

  if (streakResult === "increment") {
    nextStreak = player.streak + 1;
  } else if (streakResult === 1) {
    nextStreak = 1;
  }

  const newCoins = player.coins + amount;
  const newTotal = player.total + amount;

  const { data, error } = await db
    .from("players")
    .update({
  coins: newCoins,
  total_coins: newTotal,
  streak: nextStreak,
  last_active_date: today,
  updated_at: new Date().toISOString()
})
    .eq("name", player.name)
    .select()
    .single();

  if (error) {
    console.error("Error updating coins:", error);
    alert("Coins could not be updated. Check Supabase setup.");
    return;
  }

  updatePlayerFromRow(data);
  updateDisplay();
  await playCoinSound();

  const { error: eventError } = await db
    .from("coin_events")
    .insert({
      player_name: player.name,
      amount,
      event_type: eventType,
      date_key: today,
      week_key: getCurrentWeekKey(),
      created_at: new Date().toISOString(),
      created_by: player.name
})

  if (eventError) {
    console.error("Error logging coin event:", eventError);
  }
}

function claimMission(amount, selectId, eventType) {
  const select = document.getElementById(selectId);
  if (!select) return;
  addCoins(select.value, amount, eventType);
}

function claimLimitedMission(kind, selectId, amount, maxPerDay, eventType) {
  const select = document.getElementById(selectId);
  if (!select) return;

  const person = select.value;

  if (dailyLimits[kind][person] >= maxPerDay) {
    alert(`${playersState[person]?.name ?? capitalize(person)} already reached the ${kind} limit for today 😁`);
    return;
  }

  dailyLimits[kind][person] += 1;
  saveDailyLimits();
  addCoins(person, amount, eventType);
}

function completeRandomMission() {
  const select = document.getElementById("randomMissionPlayer");
  if (!select) return;

  addCoins(select.value, 2, "random_mission");
}

function newQuestion() {
  const question = getRandomQuestion();
  dailyState.question = question;
  updateDisplay();
  updateGameStateField("question", question);
}

function newChallenge() {
  const challenge = getRandomChallenge();
  dailyState.challenge = challenge;
  updateDisplay();
  updateGameStateField("challenge", challenge);
}

function newRandomMission() {
  const randomMission = getRandomMission();
  dailyState.randomMission = randomMission;
  updateDisplay();
  updateGameStateField("random_mission", randomMission);
}

async function saveAnswers() {
  const todayKey = getTodayKey();

  const answers = PLAYERS.map((p) => ({
    user_name: p.name,
    answer_text: document.getElementById(`${p.key}Answer`)?.value.trim() || "",
    date_key: todayKey
  }));

  const { error } = await db
    .from("daily_answers")
    .upsert(answers, { onConflict: "date_key,user_name" });

  if (error) {
    console.error("Error saving answers:", error);
    alert("Answers could not be saved.");
    return;
  }

  showToast("💬 Answers saved!", "answer");
  await loadAnswersFromSupabase();
}

async function loadAnswersFromSupabase() {
  const todayKey = getTodayKey();

  const { data, error } = await db
    .from("daily_answers")
    .select("user_name, answer_text")
    .eq("date_key", todayKey);

  if (error) {
    console.error("Error loading answers:", error);
    return;
  }

  const fields = Object.fromEntries(
    PLAYERS.map((p) => [p.name, document.getElementById(`${p.key}Answer`)])
  );

  Object.values(fields).forEach((input) => {
    if (input) input.value = "";
  });

  data.forEach((row) => {
    const input = fields[row.user_name];
    if (input) input.value = row.answer_text ?? "";
  });

  renderAnswerBoard(data);
}

function renderAnswerBoard(data) {
  const board = document.getElementById("answerBoard");
  if (!board) return;

  const order = playerNames;
  const mapped = {};

  data.forEach((row) => {
    mapped[row.user_name] = row.answer_text;
  });

  board.innerHTML = order
    .map((name) => {
      const text = mapped[name] || "No answer yet...";
      return `
        <div class="answer-display-card">
          <h4>${escapeHtml(name)}</h4>
          <p>${escapeHtml(text)}</p>
        </div>
      `;
    })
    .join("");
}

function subscribeToAnswerChanges() {
  db
    .channel("answers-live")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "daily_answers"
      },
      async () => {
        await loadAnswersFromSupabase();
      }
    )
    .subscribe();
}

function subscribeToCoinChanges() {
  db
    .channel("players-live")
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "players"
      },
      (payload) => {
        const row = payload.new;
        if (!row) return;

        updatePlayerFromRow(row);
        updateDisplay();
      }
    )
    .subscribe();
}

function subscribeToCoinEvents() {
  db
    .channel("coin-events-live")
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "coin_events"
      },
      async (payload) => {
        const row = payload.new;
        if (!row) return;

        await playCoinSound();
        showCoinAnimation(row.amount);
        showToast(`🪙 ${row.player_name} earned ${row.amount} coin${row.amount > 1 ? "s" : ""}!`, "coin");
        await loadCoinHistory();
      }
    )
    .subscribe();
}

function subscribeToWeeklyWinnerChanges() {
  db
    .channel("weekly-winner-live")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "weekly_winners"
      },
      async () => {
        await loadLatestWeeklyWinner();
      }
    )
    .subscribe();
}

function resetTodayOnly() {
  dailyLimits = {
    date: getTodayKey(),
    hugs: zeroPerPlayer(),
    compliments: zeroPerPlayer()
  };
  saveDailyLimits();

  playerKeys.map((key) => `${key}Answer`).forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.value = "";
  });

  renderAnswerBoard([]);
  showToast("🔄 Today was reset!", "success");
}

function scrollToSection(sectionId) {
  const el = document.getElementById(sectionId);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

async function initApp() {
  setDate();
  loadDailyLimits();
  updateDisplay();

  await loadPlayersFromSupabase();
  await weeklyResetCheck();
  await loadLatestWeeklyWinner();
  await loadOrCreateTodayGameState();
  await loadAnswersFromSupabase();
  await loadCoinHistory();

  subscribeToCoinChanges();
  subscribeToAnswerChanges();
  subscribeToCoinEvents();
  subscribeToWeeklyWinnerChanges();
  subscribeToGameStateChanges();

  updateDisplay();
}

initApp();

// 🔥 FIREBASE INIT
const firebaseConfig = self.APP_CONFIG.firebase;

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

// 🔔 NOTIFICATION PERMISSION
async function initNotifications() {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("PERMISSION VALUE:"), permission
      return;
    }

    await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/"
    });

    const registration = await navigator.serviceWorker.ready;

    console.log("✅ Firebase SW registered:", registration);

    const token = await messaging.getToken({
      vapidKey: self.APP_CONFIG.vapidKey,
      serviceWorkerRegistration: registration
    });

    // 🔥 SAVE DEVICE TOKEN IN SUPABASE
console.log("DEVICE TOKEN:", token);
console.log("STEP 1 after token");
console.log("db exists?", !!db);

if (!token) {
  console.log("NO TOKEN, stop");
  return;
}

let playerName = localStorage.getItem("player_name");

if (!playerName) {
  playerName = prompt("What's your name?");
  localStorage.setItem("player_name", playerName);
}
console.log("STEP 2 before upsert");

const { data, error } = await db
  .from("device_tokens")
  .upsert([
    {
    player_name: playerName,
    device_token: token,
    device_label: navigator.userAgent,
    is_active: true,
    updated_at: new Date().toISOString()
    }
  ],
  {
    onConflict: "device_token",
  })
  .select();
    
console.log("UPSERT RESULT:", data);
console.log("UPSERT ERROR:", error);

// 🚀 start bij eerste klik (belangrijk voor browser!)
document.addEventListener("click", () => {
  initNotifications();
}, { once: true });

// 📩 FOREGROUND MESSAGE
messaging.onMessage((payload) => {
  console.log("📩 Message received:", payload);

  new Notification(payload.notification.title, {
    body: payload.notification.body,
    icon: "/icon-192.png"
  });
});

} catch (err) {
  console.error("🔥 Notification error:", err)
}

}

initNotifications();