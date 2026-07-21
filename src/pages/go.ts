import type { APIRoute } from 'astro';
import registryData from '../data/registry.json';

export const prerender = false;

export const GET: APIRoute = async ({ request, redirect }) => {
  const url = new URL(request.url);
  const target = url.searchParams.get('to');

  if (!target) {
    return redirect('/', 302);
  }

  // 1. Collect all authorized URLs from your registry JSON
  const allowedUrls = new Set<string>();
  registryData.forEach(cat => {
    cat.services.forEach(service => {
      if (service.url) allowedUrls.add(service.url);
      service.subItems?.forEach(sub => {
        if (sub.url) allowedUrls.add(sub.url);
      });
    });
  });

  // 2. If the target is not in your explicit whitelist, drop them home safely
  if (!allowedUrls.has(target)) {
    return redirect('/', 302);
  }

  return redirect(target, 302);
};