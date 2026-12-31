function getActiveUrl(navItems, currentURL) {
  return navItems.map((navItem) => {
    if (navItem.link === currentURL) {
      return { ...navItem, active: true };
    } else {
      return navItem;
    }
  });
}

function filterAuthNavItems(navItems) {
  return navItems.filter((navItem) => {
    if (navItem.requiresAuth) {
      return false;
    }
    return true;
  });
}

function flashObject(status, message) {
  return { status, message };
}

export { getActiveUrl, filterAuthNavItems, flashObject };
