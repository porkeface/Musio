<template>
  <div class="user-status-wrapper">
    <div class="user-status-card">
      <div class="avatar-container">
        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Musio" alt="Avatar" class="avatar" />
        <div class="level-badge">Lv.8</div>
      </div>
      <div class="user-info">
        <h1 class="username">Musio User</h1>
        <p class="signature">音乐是灵魂的避难所。最近在听：低保真爵士</p>
        <div class="stats-row">
          <div class="stat-item">
            <span class="stat-value">128</span>
            <span class="stat-label">关注</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-value">1.2k</span>
            <span class="stat-label">粉丝</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-value">42</span>
            <span class="stat-label">动态</span>
          </div>
        </div>
      </div>
      <div class="action-buttons">
        <button class="edit-btn">编辑资料</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.user-status-wrapper {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.user-status-card {
  display: flex;
  align-items: center;
  gap: 40px;
  padding: 40px;
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px);
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.avatar-container {
  position: relative;
  flex-shrink: 0;
}

.avatar {
  width: 130px;
  height: 130px;
  border-radius: 50%;
  border: 4px solid rgba(255, 255, 255, 0.2);
  object-fit: cover;
  box-shadow: 0 4px 15px rgba(0,0,0,0.3);
}

.level-badge {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background: linear-gradient(135deg, #ff9b9b, #ff6b6b);
  color: white;
  font-size: 12px;
  font-weight: bold;
  padding: 3px 10px;
  border-radius: 12px;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.user-info {
  flex: 1;
}

.username {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 10px;
  color: #fff;
  text-shadow: 0 2px 10px rgba(0,0,0,0.2);
}

.signature {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 24px;
  line-height: 1.5;
}

.stats-row {
  display: flex;
  align-items: center;
  gap: 30px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.stat-value {
  font-size: 20px;
  font-weight: 600;
  color: #fff;
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.stat-divider {
  width: 1px;
  height: 25px;
  background: rgba(255, 255, 255, 0.15);
}

.action-buttons {
  align-self: flex-start;
}

.edit-btn {
  padding: 10px 24px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  border-radius: 22px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.edit-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.4);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
}

@media (max-width: 800px) {
  .user-status-card {
    flex-direction: column;
    text-align: center;
    padding: 30px;
    gap: 20px;
  }
  
  .stats-row {
    justify-content: center;
  }
  
  .action-buttons {
    align-self: center;
  }
}
</style>
