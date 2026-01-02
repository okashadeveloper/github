const searchBtn = document.getElementById('search-btn');
const usernameInput = document.getElementById('username');
const profileContainer = document.getElementById('profile-container');

// Global chart instance to destroy before creating a new one
let langChartInstance = null;

async function fetchData(username) {
    // Show Loading State (Skeleton Loader)
    profileContainer.innerHTML = `
        <div class="profile-card skeleton" style="height: 500px;">
            <div class="sidebar skeleton" style="height: 100%;"></div>
            <div class="main-info skeleton" style="height: 100%;"></div>
        </div>
    `;

    try {
        const [userRes, reposRes] = await Promise.all([
            fetch(`https://api.github.com/users/${username}`),
            fetch(`https://api.github.com/users/${username}/repos?per_page=100`)
        ]);

        if (!userRes.ok) {
            if (userRes.status === 404) {
                throw new Error("User not found! Please check the username.");
            } else {
                throw new Error(`Error fetching user data: ${userRes.statusText}`);
            }
        }

        const user = await userRes.json();
        const allRepos = await reposRes.json();

        // Sort repos by stars
        const topRepos = allRepos.sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 6);

        renderProfile(user, allRepos, topRepos); 
    } catch (err) {
        profileContainer.innerHTML = `<p style="color: #f85149; text-align:center; font-size: 1.2em; margin-top: 50px;">${err.message}</p>`;
    }
}

function renderProfile(user, allRepos, topRepos) {
    // 1. Calculate Languages Distribution
    const langData = {};
    allRepos.forEach(repo => {
        if (repo.language) {
            langData[repo.language] = (langData[repo.language] || 0) + 1;
        }
    });

    const chartLabels = Object.keys(langData);
    const chartValues = Object.values(langData);

    const backgroundColors = ['#238636', '#0366d6', '#dbab09', '#e44b00', '#8250df', '#adadad', '#6a737d', '#f65c63', '#563d7c', '#f1e05a'];
    const dynamicBackgroundColors = chartLabels.map((_, index) => backgroundColors[index % backgroundColors.length]);

    // 2. Contribution Graph URL
    const graphUrl = `https://ghchart.rshah.org/238636/${user.login}`;

    // Format Joined Date
    const joinedDate = new Date(user.created_at).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric'
    });

    // 3. Inject HTML
    profileContainer.innerHTML = `
        <div class="profile-card">
            <aside class="sidebar">
                <img src="${user.avatar_url}" alt="${user.login}" class="avatar">
                <h1 class="name">${user.name || user.login}</h1>
                <p class="login">@${user.login}</p>
                
                <a href="${user.html_url}" target="_blank" class="view-profile-btn">
                    View GitHub Profile
                </a>

                <div style="margin-top: 25px;">
                    <p class="bio">${user.bio || 'This profile has no public bio.'}</p>
                    <p>📍 ${user.location || 'Remote'}</p>
                    <p>📅 Joined: ${joinedDate}</p>
                    ${user.company ? `<p>🏢 ${user.company}</p>` : ''}
                </div>
            </aside>

            <main class="main-info">
                <div class="stats-bar">
                    <div class="stat-item"><span class="stat-label">Repos</span><span class="stat-val">${user.public_repos}</span></div>
                    <div class="stat-item"><span class="stat-label">Followers</span><span class="stat-val">${user.followers}</span></div>
                    <div class="stat-item"><span class="stat-label">Following</span><span class="stat-val">${user.following}</span></div>
                </div>

                <h3 class="section-title">Contribution Activity</h3>
                <div class="graph-container">
                    <img src="${graphUrl}" alt="activity graph">
                </div>

                ${chartLabels.length > 0 ? `
                    <div class="chart-container">
                        <h3 class="section-title">Top Languages</h3>
                        <canvas id="langChart"></canvas>
                    </div>
                ` : ''}

                <h3 class="section-title">Top Repositories</h3>
                <div class="repos-grid">
                    ${topRepos.map(repo => `
                        <div class="repo-card">
                            <a href="${repo.html_url}" target="_blank">${repo.name}</a>
                            <p class="repo-desc">${repo.description || 'No description provided.'}</p>
                            <span>⭐ ${repo.stargazers_count} | 🍴 ${repo.forks_count} | ${repo.language || 'Code'}</span>
                        </div>
                    `).join('')}
                </div>
            </main>
        </div>
    `;

    // 4. Render Chart (If data exists)
    if (chartLabels.length > 0) {
        const ctx = document.getElementById('langChart').getContext('2d');
        
        if (langChartInstance) {
            langChartInstance.destroy();
        }

        langChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: chartLabels,
                datasets: [{
                    data: chartValues,
                    backgroundColor: dynamicBackgroundColors,
                    borderColor: '#0d1117',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: '#c9d1d9' } }
                }
            }
        });
    }
}

// Event Listeners
searchBtn.addEventListener('click', () => {
    const val = usernameInput.value.trim();
    if (val) fetchData(val);
});

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const val = usernameInput.value.trim();
        if (val) fetchData(val);
    }
});