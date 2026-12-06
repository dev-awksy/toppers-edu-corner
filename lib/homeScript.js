// JavaScript logic for Toppers Study Corner Homepage

export function getHeroBadgeText() {
  return 'Toppers Study Corner • Matric, FSc & Tech Skills';
}

export function runQuickSearch(event, searchText, router) {
  event.preventDefault();
  const cleanQuery = searchText.trim();
  if (!cleanQuery) {
    router.push('/notes');
    return;
  }
  router.push('/notes');
}