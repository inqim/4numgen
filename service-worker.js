const CACHE_NAME = 'number-generator-v1.0.0';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json'
];

// 설치 이벤트 - 캐시에 파일들 저장
self.addEventListener('install', (event) => {
  console.log('[Service Worker] 설치 중...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] 파일들을 캐시에 저장 중...');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('[Service Worker] 모든 파일이 캐시되었습니다');
        return self.skipWaiting(); // 즉시 활성화
      })
  );
});

// 활성화 이벤트 - 이전 버전 캐시 정리
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] 활성화 중...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] 이전 캐시 삭제:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('[Service Worker] 활성화 완료');
      return self.clients.claim(); // 모든 클라이언트 제어
    })
  );
});

// fetch 이벤트 - 네트워크 요청 가로채기
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // 캐시에 있으면 캐시에서 반환
        if (response) {
          console.log('[Service Worker] 캐시에서 반환:', event.request.url);
          return response;
        }
        
        // 캐시에 없으면 네트워크에서 가져오기
        console.log('[Service Worker] 네트워크에서 가져오기:', event.request.url);
        return fetch(event.request).then((response) => {
          // 유효한 응답인지 확인
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }
          
          // 응답을 복제해서 캐시에 저장
          const responseToCache = response.clone();
          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });
          
          return response;
        }).catch(() => {
          // 네트워크도 실패하면 오프라인 페이지나 기본 응답
          if (event.request.destination === 'document') {
            return caches.match('./index.html');
          }
        });
      })
  );
});

// 메시지 수신 처리
self.addEventListener('message', (event) => {
  console.log('[Service Worker] 메시지 수신:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({version: CACHE_NAME});
  }
});

console.log('[Service Worker] 서비스 워커가 로드되었습니다');

// 오프라인 감지 및 처리
self.addEventListener('online', () => {
  console.log('[Service Worker] 온라인 상태');
});

self.addEventListener('offline', () => {
  console.log('[Service Worker] 오프라인 상태');
});