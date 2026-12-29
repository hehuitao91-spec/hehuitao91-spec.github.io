// Keep earlier study and theme bookmarks usable without reopening bundled textbooks.
(() => {
  const url = new URL(location.href)
  if (['book','shelf','mode','import'].some(key=>url.searchParams.has(key)) || /^#[ABCD]$/.test(url.hash)) {
    const study = new URL('learn.html', url)
    study.search = url.search
    study.hash = url.hash
    location.replace(study.href)
  }
})()
