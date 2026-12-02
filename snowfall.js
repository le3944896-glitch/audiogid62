/* Атмосферный снегопад для «Аудиогид по Рязани».
   Медленный, воздушный, в форме настоящих снежинок (шестилучевые звёзды).
   Чисто декоративный эффект поверх страницы — не влияет на контент и логику. */
(function () {
  'use strict';

  var c = document.createElement('canvas');
  if (!c.getContext) { return; }

  // Уважаем системный выбор «меньше движения».
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
  if (document.getElementById('snow-canvas')) { return; }

  c.id = 'snow-canvas';
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText =
    'position:fixed;top:0;left:0;width:100%;height:100%;' +
    'pointer-events:none;z-index:9998;';

  var body = document.body || document.documentElement;
  body.appendChild(c);
  var ctx = c.getContext('2d');

  var resize = function () {
    c.width = window.innerWidth;
    c.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  // Немного частиц — атмосфера, а не метель.
  var isMobile = window.innerWidth < 640;
  var count = isMobile ? 26 : 42;

  function rand(min, max) { return min + Math.random() * (max - min); }

  function createFlake(initial) {
    // Типы: 0 — пушистая звезда-снежинка, 1 — средняя точка, 2 — мелкая пылинка.
    var type = Math.random() < 0.45 ? 0 : (Math.random() < 0.6 ? 1 : 2);
    var size = type === 0 ? rand(3.2, 6.2) : (type === 1 ? rand(1.6, 2.8) : rand(0.9, 1.5));
    return {
      x: Math.random() * c.width,
      y: initial ? Math.random() * c.height : rand(-20, -5),
      // Низкая вертикальная скорость — медленный снегопад.
      v: rand(18, 38),
      amplitude: rand(20, 70),      // размах покачивания в пикселях
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: rand(0.25, 0.6),  // плавность покачивания
      drift: rand(6, 16),           // общий медленный дрейф вбок
      size: size,
      spin: rand(0.2, 0.9),         // вращение снежинки
      angle: Math.random() * Math.PI * 2,
      alpha: type === 2 ? rand(0.4, 0.7) : rand(0.75, 0.95),
      type: type,
      blur: type === 0 ? rand(0.6, 1.3) : 0.4
    };
  }

  var flakes = [];
  for (var i = 0; i < count; i++) { flakes.push(createFlake(true)); }

  // Рисуем шестилучевую снежинку в центре (x, y).
  function drawSnowflake(x, y, r, angle, alpha, blur) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(255,255,255,0.8)';
    ctx.shadowBlur = blur;
    ctx.globalAlpha = alpha;

    var arm = r;
    var branch = r * 0.4;

    ctx.lineWidth = Math.max(0.8, r * 0.14);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineCap = 'round';

    // 6 лучей.
    for (var k = 0; k < 6; k++) {
      var rot = k * Math.PI / 3;

      // Центральный луч.
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(arm * Math.cos(rot), arm * Math.sin(rot));
      ctx.stroke();

      // Боковые ответвления (пушистость).
      for (var s = -1; s <= 1; s += 2) {
        var bx = Math.cos(rot + s * Math.PI / 6) * branch;
        var by = Math.sin(rot + s * Math.PI / 6) * branch;
        ctx.beginPath();
        ctx.moveTo(arm * 0.55 * Math.cos(rot), arm * 0.55 * Math.sin(rot));
        ctx.lineTo(arm * 0.55 * Math.cos(rot) + bx, arm * 0.55 * Math.sin(rot) + by);
        ctx.stroke();
      }
    }

    // Мягкое ядро — придаёт лёгкое свечение.
    var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.9);
    grad.addColorStop(0, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.045, (now - last) / 1000);
    last = now;

    ctx.clearRect(0, 0, c.width, c.height);

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];

      // Атмосферное падение: медленно вниз + плавное покачивание + лёгкий дрейф.
      f.y += f.v * dt;
      f.phase += f.phaseSpeed * dt;
      f.x += Math.sin(f.phase) * 0.55 * f.amplitude * dt + f.drift * dt;
      f.angle += f.spin * dt;

      // Когда улетел вниз — начинаем сверху с новыми свойствами.
      if (f.y - f.size > c.height) {
        var nf = createFlake(false);
        nf.y = -8;
        flakes[i] = nf;
        continue;
      }

      if (f.type === 0) {
        drawSnowflake(f.x, f.y, f.size, f.angle, f.alpha, f.blur);
      } else {
        // Мелкие точки/пылинки — просто мягкие круги.
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + f.alpha + ')';
        ctx.fill();
      }
    }

    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
