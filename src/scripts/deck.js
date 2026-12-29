const data = JSON.parse(document.getElementById('card-data').textContent);

function pickRandom(arr) {
	return arr[Math.floor(Math.random() * arr.length)];
}

function showScreen(id) {
	document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
	document.getElementById(id).classList.add('active');
	document.body.style.overflow = id === 'screen-result' ? 'auto' : 'hidden';
}

function runShuffleAnimation(type) {
	const arena = document.getElementById('shuffle-arena');
	const imgSrc = type === 'crit' ? '/images/card-back-crit.png' : '/images/card-back-fumble.png';
	const CARD_COUNT = 10;
	const CARD_W = 120;
	const CARD_H = 168;

	arena.innerHTML = '';

	// Create cards in a scattered pile
	const cards = [];
	for (let i = 0; i < CARD_COUNT; i++) {
		const card = document.createElement('div');
		card.className = 'anim-card';
		card.style.width = `${CARD_W}px`;
		card.style.height = `${CARD_H}px`;
		card.style.zIndex = i;

		const img = document.createElement('img');
		img.src = imgSrc;
		img.alt = '';
		img.width = CARD_W;
		img.height = CARD_H;
		card.appendChild(img);

		// Start stacked in center with slight offset
		const offsetX = (Math.random() - 0.5) * 8;
		const offsetY = (Math.random() - 0.5) * 8;
		const rot = (Math.random() - 0.5) * 6;
		card.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rot}deg)`;

		arena.appendChild(card);
		cards.push(card);
	}

	// Phase 1: Scatter outward in a circle (0-400ms)
	requestAnimationFrame(() => {
		cards.forEach((card, i) => {
			const angle = (i / CARD_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
			const radius = 160 + Math.random() * 100;
			const x = Math.cos(angle) * radius;
			const y = Math.sin(angle) * radius;
			const rot = (Math.random() - 0.5) * 40;
			card.style.transition = 'transform 0.4s cubic-bezier(0.23, 1, 0.32, 1)';
			card.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
		});
	});

	// Phase 2: Rapid shuffle — cards orbit/swap (400-1600ms)
	const shuffleInterval = setInterval(() => {
		cards.forEach((card, i) => {
			const angle = Math.random() * Math.PI * 2;
			const radius = 100 + Math.random() * 140;
			const x = Math.cos(angle) * radius;
			const y = Math.sin(angle) * radius;
			const rot = (Math.random() - 0.5) * 50;
			card.style.transition = 'transform 0.25s cubic-bezier(0.23, 1, 0.32, 1)';
			card.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
			card.style.zIndex = Math.floor(Math.random() * CARD_COUNT);
		});
	}, 250);

	// Phase 3: Collapse back to pile, chosen card rises (1600-2400ms)
	setTimeout(() => {
		clearInterval(shuffleInterval);
		const chosenIdx = Math.floor(Math.random() * CARD_COUNT);

		cards.forEach((card, i) => {
			if (i === chosenIdx) {
				// Chosen card rises up and scales
				card.style.transition = 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1), box-shadow 0.5s ease';
				card.style.transform = 'translate(0, -60px) rotate(0deg) scale(1.15)';
				card.style.zIndex = 100;
				card.style.boxShadow = `0 16px 48px rgba(0,0,0,0.6), 0 0 30px ${borderColor}44`;
			} else {
				// Others collapse to a pile
				const offsetX = (Math.random() - 0.5) * 10;
				const offsetY = 20 + Math.random() * 10;
				const rot = (Math.random() - 0.5) * 8;
				card.style.transition = 'transform 0.4s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.4s ease';
				card.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rot}deg) scale(0.9)`;
				card.style.opacity = '0.4';
			}
		});
	}, 1600);

	// Phase 4: Flash the chosen card and transition to result
	setTimeout(() => {
		const chosenIdx = [...arena.children].findIndex(c => c.style.zIndex === '100');
		const chosen = arena.children[chosenIdx] || arena.children[0];
		chosen.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
		chosen.style.transform = 'translate(0, -60px) rotate(0deg) scale(1.3)';
		chosen.style.opacity = '0';
	}, 2300);
}

function drawCard(type) {
	const pool = data[type];
	const label = type === 'crit' ? 'Critical Hit' : 'Fumble';
	const colorClass = type === 'crit' ? 'crit' : 'fumble';

	showScreen('screen-shuffle');
	runShuffleAnimation(type);

	setTimeout(() => {
		const resultTitle = document.getElementById('result-title');
		resultTitle.textContent = label;
		resultTitle.className = `result-title ${colorClass}`;

		document.querySelectorAll('.weapon-card').forEach(card => {
			const weapon = card.dataset.weapon;
			const cardsForType = pool.filter(c => c.type === weapon);
			const chosen = cardsForType.length > 0
				? pickRandom(cardsForType)
				: { title: 'No cards defined', effect: 'Add cards to the YAML file for this type.' };

			card.className = `weapon-card ${colorClass}`;
			card.querySelector('.card-effect-title').textContent = chosen.title;
			card.querySelector('.card-effect-text').textContent = chosen.effect;
		});

		showScreen('screen-result');
	}, 2600);
}

document.querySelectorAll('.deck').forEach(btn => {
	btn.addEventListener('click', () => drawCard(btn.dataset.type));
});

document.getElementById('btn-back').addEventListener('click', () => {
	showScreen('screen-title');
});
