// Viralkand - Main Application JavaScript

class Viralkand {
    constructor() {
        this.videos = [];
        this.apiUrl = '/api';
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadVideos();
    }

    bindEvents() {
        // Player Modal
        const closePlayer = document.getElementById('closePlayer');
        const playerModal = document.getElementById('playerModal');
        closePlayer?.addEventListener('click', () => {
            this.closeModal(playerModal);
            document.getElementById('mainPlayer').pause();
        });
        playerModal?.addEventListener('click', (e) => {
            if (e.target === playerModal) {
                this.closeModal(playerModal);
                document.getElementById('mainPlayer').pause();
            }
        });

        // Search
        const searchInput = document.getElementById('searchInput');
        searchInput?.addEventListener('input', (e) => this.filterVideos(e.target.value));

        // Categories
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });
    }

    openModal(modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeModal(modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    async loadVideos() {
        try {
            const response = await fetch(`${this.apiUrl}/videos`);
            if (response.ok) {
                this.videos = await response.json();
                this.renderVideos(this.videos);
            }
        } catch (error) {
            console.log('Loading sample videos...');
            this.loadSampleVideos();
        }
    }

    loadSampleVideos() {
        this.videos = [
            { id: 1, title: 'Amazing Nature Documentary', description: 'Explore the wonders of nature', duration: '12:34', views: '1.2M', date: '2 days ago' },
            { id: 2, title: 'Epic Gaming Moments', description: 'Best gaming highlights of 2025', duration: '8:45', views: '890K', date: '5 days ago' },
            { id: 3, title: 'Cooking Masterclass', description: 'Learn to cook like a pro chef', duration: '15:20', views: '456K', date: '1 week ago' },
            { id: 4, title: 'City Night Timelapse', description: 'Beautiful city lights at night', duration: '5:30', views: '2.1M', date: '3 days ago' },
            { id: 5, title: 'Tech Review 2025', description: 'Latest gadgets reviewed', duration: '18:00', views: '678K', date: '4 days ago' },
            { id: 6, title: 'Music Festival Highlights', description: 'Best moments from the festival', duration: '22:15', views: '1.5M', date: '1 day ago' },
        ];
        this.renderVideos(this.videos);
    }

    renderVideos(videos) {
        const grid = document.getElementById('videoGrid');
        if (!grid) return;

        grid.innerHTML = videos.map((video, index) => `
            <div class="video-card" data-id="${video.id}" style="animation-delay: ${index * 0.1}s">
                <div class="video-thumbnail">
                    ${video.src ? `
                        <video 
                            class="thumbnail-video" 
                            src="${video.src}" 
                            muted 
                            preload="metadata"
                            data-video-id="${video.id}"
                        ></video>
                        <canvas class="thumbnail-canvas" id="canvas-${video.id}" style="display:none;"></canvas>
                    ` : `
                        <div class="placeholder-thumbnail" style="width:100%;height:100%;background:linear-gradient(135deg, #${this.getRandomColor()} 0%, #${this.getRandomColor()} 100%);display:flex;align-items:center;justify-content:center;">
                            <span style="font-size:3rem;opacity:0.5;">▶</span>
                        </div>
                    `}
                    <span class="video-duration">${video.duration || '0:00'}</span>
                    <div class="play-overlay">▶</div>
                </div>
                <div class="video-info">
                    <h3>${video.title}</h3>
                    <div class="video-meta">
                        <span>${video.views || '0'} views</span>
                        <span>•</span>
                        <span>${video.date || 'Recently'}</span>
                    </div>
                </div>
            </div>
        `).join('');

        // Generate thumbnails from random video frame
        this.generateThumbnails();
        // Add hover preview events
        this.addHoverEvents();
        // Add click to play events
        this.addClickEvents();
    }

    getRandomColor() {
        const colors = ['8b5cf6', '06b6d4', 'ec4899', 'f59e0b', '10b981', '3b82f6'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    generateThumbnails() {
        document.querySelectorAll('.thumbnail-video').forEach(video => {
            video.addEventListener('loadedmetadata', () => {
                // Seek to a random position (between 10% and 50% of video)
                const randomTime = video.duration * (0.1 + Math.random() * 0.4);
                video.currentTime = randomTime;
            });

            video.addEventListener('seeked', () => {
                // Video has seeked to random position, now it shows that frame
                video.style.opacity = '1';
            });

            // Initially hide video until thumbnail is ready
            video.style.opacity = '0';
            video.style.transition = 'opacity 0.3s';
            
            // Load the video metadata
            video.load();
        });
    }

    addHoverEvents() {
        document.querySelectorAll('.video-card').forEach(card => {
            const video = card.querySelector('.thumbnail-video');
            if (!video) return;

            let hoverTimeout;

            card.addEventListener('mouseenter', () => {
                hoverTimeout = setTimeout(() => {
                    video.currentTime = 0;
                    video.play().catch(() => {});
                }, 500); // Start playing after 500ms hover
            });

            card.addEventListener('mouseleave', () => {
                clearTimeout(hoverTimeout);
                video.pause();
                // Return to random thumbnail frame
                const randomTime = video.duration * (0.1 + Math.random() * 0.4);
                video.currentTime = randomTime;
            });
        });
    }

    addClickEvents() {
        document.querySelectorAll('.video-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.dataset.id;
                const video = this.videos.find(v => v.id == id);
                if (video) this.playVideo(video);
            });
        });
    }

    playVideo(video) {
        const modal = document.getElementById('playerModal');
        const player = document.getElementById('mainPlayer');
        const title = document.getElementById('videoTitle');
        const description = document.getElementById('videoDescription');

        if (video.src) {
            player.src = video.src;
            player.play();
        }
        title.textContent = video.title;
        description.textContent = video.description;
        this.openModal(modal);
    }

    filterVideos(query) {
        const filtered = this.videos.filter(v => 
            v.title.toLowerCase().includes(query.toLowerCase()) ||
            v.description.toLowerCase().includes(query.toLowerCase())
        );
        this.renderVideos(filtered);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    window.app = new Viralkand();
});
