import { parse } from 'node-html-parser';
import { marked } from 'marked';

async function extractFreeForDev() {
    const url = 'https://raw.githubusercontent.com/ripienaar/free-for-dev/master/README.md';
    
    try {
        // 1. Fetch the raw Markdown content
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const markdown = await response.text();

        // 2. Convert Markdown to HTML
        const html = marked.parse(markdown);

        // 3. Load the HTML into node-html-parser
        const root = parse(html);
        const catalog = [];

        // 4. Extract h2 as categories
        const h2Elements = root.querySelectorAll('h2');
        
        for (const el of h2Elements) {
            const categoryName = el.textContent.trim();
            const services = [];

            // Traverse next siblings to find the first 'UL' before the next 'H2'
            let nextNode = el.nextElementSibling;
            let targetUl = null;
            
            while (nextNode && nextNode.tagName !== 'H2') {
                if (nextNode.tagName === 'UL') {
                    targetUl = nextNode;
                    break;
                }
                nextNode = nextNode.nextElementSibling;
            }

            if (targetUl) {
                // Get direct top-level list items
                const listItems = targetUl.childNodes.filter(node => node.tagName === 'LI');
                
                for (const li of listItems) {
                    const nestedUl = li.querySelector('ul');

                    if (nestedUl) {
                        // Pattern 2: Main service heading with a structured sub-list of features
                        const primaryAnchor = li.querySelector('p > a') || li.querySelector('a');
                        const serviceName = primaryAnchor ? primaryAnchor.textContent.trim() : '';
                        const serviceUrl = primaryAnchor ? primaryAnchor.getAttribute('href') || '' : '';

                        // Extract sub-items into a clean structured array
                        const subItemsNodes = nestedUl.childNodes.filter(node => node.tagName === 'LI');
                        const subItems = subItemsNodes.map(sub => {
                            const subAnchor = sub.querySelector('a');
                            const subFullText = sub.textContent.trim();
                            
                            let subName = '';
                            let subUrl = null;
                            let subDescription = subFullText;

                            if (subAnchor) {
                                subName = subAnchor.textContent.trim();
                                subUrl = subAnchor.getAttribute('href') || null;
                                
                                // Strip out the anchor text from the beginning if present
                                if (subFullText.startsWith(subName)) {
                                    subDescription = subFullText.slice(subName.length).replace(/^[\s\-–—:]+/, '').trim();
                                }
                            } else {
                                // Plain text sub-item (e.g., "App Engine - 28 frontend instance hours...")
                                const separatorMatch = subFullText.match(/^(.+?)(?:\s*[-–—:]\s*)([\s\S]*)$/);
                                if (separatorMatch) {
                                    subName = separatorMatch[1].trim();
                                    subDescription = separatorMatch[2].trim();
                                } else {
                                    subName = subFullText;
                                    subDescription = '';
                                }
                            }

                            return {
                                name: subName,
                                url: subUrl,
                                description: subDescription
                            };
                        });

                        services.push({
                            name: serviceName,
                            url: serviceUrl,
                            description: null,
                            subItems: subItems
                        });
                    } else {
                        // Pattern 1: Flat list item with a single description string
                        const anchor = li.querySelector('a');
                        const serviceName = anchor ? anchor.textContent.trim() : '';
                        const serviceUrl = anchor ? anchor.getAttribute('href') || '' : '';
                        
                        const fullText = li.textContent.trim();
                        let description = fullText;
                        if (serviceName && fullText.startsWith(serviceName)) {
                            description = fullText.slice(serviceName.length).replace(/^[\s\-–—]+/, '').trim();
                        }

                        services.push({
                            name: serviceName,
                            url: serviceUrl,
                            description: description,
                            subItems: []
                        });
                    }
                }
            }

            if (services.length > 0) {
                catalog.push({
                    category: categoryName,
                    services: services
                });
            }
        }

        // 5. Output the result as formatted JSON
        console.log(JSON.stringify(catalog, null, 2));

    } catch (error) {
        console.error('Failed to process the repository:', error);
    }
}

extractFreeForDev();