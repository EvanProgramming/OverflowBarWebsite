export function structuredData(page, { product, origin, repository, download, version }) {
  if (page.notFound) return '';
  const home = origin + '/';
  const url = home + page.path;
  const localeHome = page.language === 'en' ? home : home + 'zh/';
  const site = { '@id': home + '#website' };
  const software = { '@id': home + '#software' };
  const author = { '@type': 'Organization', name: 'OverflowBar', url: home, sameAs: repository };
  const graph = [{
    '@type': 'WebSite', ...site, name: product, url: home, inLanguage: ['en', 'zh-CN']
  }];
  const webPage = {
    '@type': 'WebPage', '@id': url + '#webpage', url, name: page.title, description: page.description,
    inLanguage: page.language, isPartOf: site, dateModified: page.updated
  };
  graph.push(webPage);
  if (page.source === 'home') {
    webPage.mainEntity = software;
    graph.push({
      '@type': 'SoftwareApplication', ...software, name: product, url: home, description: page.description,
      applicationCategory: 'UtilitiesApplication', operatingSystem: 'macOS 15, macOS 26, macOS 27',
      softwareVersion: version, isAccessibleForFree: true,
      license: repository + '/blob/main/LICENSE', downloadUrl: download, sameAs: repository,
      image: origin + '/assets/app-icon.png', screenshot: ['row-open', 'layout-preview', 'setup-example'].map(name => origin + '/assets/' + name + '.webp'),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', url: localeHome + 'install/' }
    });
  } else {
    webPage.breadcrumb = { '@id': url + '#breadcrumb' };
    graph.push({
      '@type': 'BreadcrumbList', ...webPage.breadcrumb,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: product, item: localeHome },
        { '@type': 'ListItem', position: 2, name: page.label, item: url }
      ]
    });
  }
  if (page.article) {
    webPage.mainEntity = { '@id': url + '#article' };
    graph.push({
      '@type': 'Article', ...webPage.mainEntity, mainEntityOfPage: { '@id': webPage['@id'] },
      headline: page.title, description: page.description, inLanguage: page.language,
      dateModified: page.updated, author, publisher: author,
      ...(page.image && { image: origin + '/assets/' + page.image })
    });
  }
  return '<script type="application/ld+json">' + JSON.stringify({
    '@context': 'https://schema.org', '@graph': graph
  }).replaceAll('<', '\\u003c') + '</script>';
}
