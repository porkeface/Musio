<template>
  <link rel="stylesheet" id="boxmoe-style-css" href="https://adydc.cc/wp-content/themes/assets/../assets/css/style.css?ver=13.12" type="text/css" media="all">
  <link rel="stylesheet" id="theme-style-css" href="https://adydc.cc/wp-content/themes/assets/../assets/css/theme.min.css?ver=13.12" type="text/css" media="all">
<header class="boxmoe_header">
      <nav class="navbar navbar-expand-lg w-100 scrolled nav-up boxed mx-auto">
        <div class="container d-flex justify-content-between align-items-center">
          <button class="navbar-toggler offcanvas-nav-btn" type="button">
            <span class="navbar-toggler-bar"></span>
            <span class="navbar-toggler-bar"></span>
            <span class="navbar-toggler-bar"></span>
          </button>
          <a class="navbar-brand mx-auto" href="https://adydc.cc">
            <span class="text-inverse">死神の小站-社区交流站</span></a>
          <div class="d-flex d-lg-none align-items-center">
            <form class="mobile-search-form" role="search" method="get" action="https://adydc.cc/">
              <input type="search" class="mobile-search-input" placeholder="搜索..." aria-label="Search" name="s" value="">
              <button type="submit" class="mobile-search-btn">
                <i class="fa fa-search"></i>
              </button>
            </form>
            <button class="mobile-user-btn ms-2" type="button">
              <i class="fa fa-user"></i>
            </button>
                                  </div>
          <div class="offcanvas offcanvas-start offcanvas-nav width">
            <div class="offcanvas-header">
              <a href="https://adydc.cc" class="text-inverse">
                <span class="text-inverse">死神の小站-社区交流站</span></a>
              <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
            </div>
                          <div class="lighting d-lg-none ">
            <ul>
              <li data-bs-theme-value="light" aria-pressed="true" class="active">Light</li>
              <li data-bs-theme-value="dark" aria-pressed="false">Dark</li>
              <li data-bs-theme-value="auto" aria-pressed="false">Auto</li>
            </ul>
          </div>
            <div class="offcanvas-body pt-0 align-items-center">
             <ul id="menu-menu-1" class="navbar-nav mx-auto align-items-lg-center">
<li class="nav-item">	<a href="https://adydc.cc/" class="nav-link active">首页</a>
</li>

<li class="nav-item">	<a href="https://adydc.cc/?page_id=174" class="nav-link">新人必看！！</a>
</li>

<li class="nav-item">	<a href="https://adydc.cc/?page_id=228" class="nav-link">解压工具和下载工具地址</a>
</li>
</ul>              <div class="nav-right-section d-flex align-items-center">
                <div class="search-box">
                  <form class="search-form" role="search" method="get" action="https://adydc.cc/">
                    <input type="search" class="search-input" placeholder="搜索..." aria-label="Search" name="s" value="">
                    <button type="submit" class="search-btn">
                      <i class="fa fa-search"></i>
                    </button>
                  </form>
                </div>
                <div class="dropdown">
                <button class="float-btn bd-theme" type="button" aria-expanded="false" data-bs-toggle="dropdown" aria-label="Toggle theme (auto)">
                    <i class="fa fa-sun-o"></i>
                    <span class="visually-hidden bs-theme-text">主题颜色切换</span>
                </button>
                <ul class="bs-theme dropdown-menu dropdown-menu-end " aria-labelledby="bs-theme-text">
                    <li>
                        <button type="button" class="dropdown-item d-flex align-items-center" data-bs-theme-value="light" aria-pressed="false">
                            <i class="fa fa-sun-o"></i>
                            <span class="ms-2">Light</span>
                        </button>
                    </li>
                    <li>
                        <button type="button" class="dropdown-item d-flex align-items-center" data-bs-theme-value="dark" aria-pressed="false">
                            <i class="fa fa-moon-o"></i>
                            <span class="ms-2">Dark</span>
                        </button>
                    </li>
                    <li>
                        <button type="button" class="dropdown-item d-flex align-items-center" data-bs-theme-value="auto" aria-pressed="false">
                            <i class="fa fa-adjust"></i>
                            <span class="ms-2">Auto</span>
                        </button>
                    </li>
                </ul>
            </div>
                                                 </div>
            </div>
          </div>
        </div>
      </nav>
    </header> 
  <main>
    <div id="wrap" style="background-color:cadetblue;">
      <span class="wrap-body">
        <a class="item" style="background-color: aliceblue;">收藏</a>
        <a class="item" style="background-color: aliceblue;">歌单</a>
        <a class="item" style="background-color: aliceblue;">喜欢</a>
        <a class="item" style="background-color: aliceblue;">收藏</a>
        <a class="item" style="background-color: aliceblue;">全部歌曲</a>
        <a class="item" style="background-color: aliceblue;">听歌报告</a>
      </span>
    </div>
  </main>

</template>

<script lang="ts" setup>

</script>

<style scoped>
*,template{
  margin: 0;
  padding: 0;
  height: 100%;
  width: auto;
}
#wrap {
  display: flex;
  justify-content: center;
  font-size: 15px;
  border-radius: 10px;
  box-shadow: 10px;
  padding: 10px;
}
.wrap-body{
  display: flex;
  flex-wrap: wrap;

  gap: 10px;
  padding: 10px;
  border-radius: 5px;
  background-color: aquamarine;
}
.item {
  flex-grow: 1;
  height: 100px;
  width: 300px;
  display: inline-block;
  border-radius: 10px;
  box-shadow: 10px;
  text-align: center;
  line-height: 100px;
}

</style>