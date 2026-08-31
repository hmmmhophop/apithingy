var moonCount = 0;

function moonPath(phase){
  var angle = 2 * Math.PI * phase;
  var cos = Math.cos(angle);
  var waxing = Math.sin(angle) >= 0;

  var shadowWidth = Math.abs(150 * cos);
  var outerSweep = waxing ? 1 : 0;
  var shadowSweep = waxing === (cos > 0) ? 0 : 1;

  return 'M 200,50' +
         ' A 150,150 0 0,' + outerSweep + ' 200,350' +
         ' A ' + shadowWidth + ',150 0 0,' + shadowSweep + ' 200,50 Z';
}

function moonIllumination(phase){
  return (1 - Math.cos(2 * Math.PI * phase)) / 2;
}

function createMoon(element, options){
  options = options || {};

  var size = options.size || 200;
  var withCraters = options.craters !== false;
  var seed = options.seed || 12345;
  var id = 'moon' + (++moonCount);

  if (typeof element === 'string'){
    element = document.getElementById(element);
  }

  function random(){
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  function randomSpots(count, minSize, maxSize, spread){
    var list = [];
    for (var i = 0; i < count; i++){
      var angle = random() * 2 * Math.PI;
      var dist = Math.sqrt(random()) * spread;
      list.push({
        x: 200 + Math.cos(angle) * dist,
        y: 200 + Math.sin(angle) * dist,
        size: minSize + random() * (maxSize - minSize),
        flatten: Math.sqrt(1 - (dist / 150) * (dist / 150)),
        turn: angle * 180 / Math.PI,
        shade: 0.25 + random() * 0.75
      });
    }
    return list;
  }

  var maria = randomSpots(8, 16, 46, 108);
  var craters = withCraters ? randomSpots(42, 5, 21, 132) : [];

  function softBlob(name, color, strength){
    return '<radialGradient id="' + name + '">' +
             '<stop offset="30%" stop-color="' + color + '" stop-opacity="' + strength + '"/>' +
             '<stop offset="100%" stop-color="' + color + '" stop-opacity="0"/>' +
           '</radialGradient>';
  }

  function ellipse(spot, rx, ry, extra){
    return '<ellipse cx="' + spot.x + '" cy="' + spot.y + '" rx="' + rx + '" ry="' + ry +
           '" transform="rotate(' + spot.turn + ' ' + spot.x + ' ' + spot.y + ')" ' + extra + '/>';
  }

  function surface(base, mariaFill, craterColor, rimColor){
    var out = '<circle cx="200" cy="200" r="150" fill="' + base + '"/>';

    for (var i = 0; i < maria.length; i++){
      out += ellipse(maria[i], maria[i].size * 1.4, maria[i].size * 1.15,
                     'fill="' + mariaFill + '"');
    }
    for (var j = 0; j < craters.length; j++){
      var c = craters[j];
      var lift = c.size * 0.22;

      out += ellipse(c, c.size * c.flatten, c.size,
                     'fill="' + craterColor + '" opacity="' + (c.shade * 0.4) + '"');

      out += ellipse({ x: c.x - lift * c.flatten, y: c.y - lift, turn: c.turn },
                     c.size * 0.82 * c.flatten, c.size * 0.82,
                     'fill="none" stroke="' + rimColor + '" stroke-width="1.2" opacity="' + (c.shade * 0.5) + '"');
    }
    return out;
  }

  element.innerHTML =
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 400 400">' +
      '<defs>' +
        '<radialGradient id="' + id + 'Lit" cx="36%" cy="32%" r="80%">' +
          '<stop offset="0%" stop-color="#fdfaf3"/>' +
          '<stop offset="58%" stop-color="#ded8cb"/>' +
          '<stop offset="100%" stop-color="#8f8a80"/>' +
        '</radialGradient>' +
        '<radialGradient id="' + id + 'Dark" cx="40%" cy="36%" r="82%">' +
          '<stop offset="0%" stop-color="#20222f"/>' +
          '<stop offset="100%" stop-color="#0c0d16"/>' +
        '</radialGradient>' +
        '<filter id="' + id + 'Soft" filterUnits="userSpaceOnUse" x="-40" y="-40" width="480" height="480">' +
          '<feGaussianBlur stdDeviation="3"/></filter>' +
        softBlob(id + 'MareDark', '#05060c', 0.75) +
        softBlob(id + 'MareLit', '#7d776a', 0.5) +
        '<radialGradient id="' + id + 'HaloGrad">' +
          '<stop offset="72%" stop-color="#b9c4ff" stop-opacity="0.45"/>' +
          '<stop offset="100%" stop-color="#b9c4ff" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<clipPath id="' + id + 'Disc"><circle cx="200" cy="200" r="150"/></clipPath>' +
        '<mask id="' + id + 'Mask">' +
          '<rect width="400" height="400" fill="black"/>' +
          '<path id="' + id + 'Path" fill="white" filter="url(#' + id + 'Soft)"/>' +
        '</mask>' +
      '</defs>' +

      '<circle id="' + id + 'Halo" cx="200" cy="200" r="200" fill="url(#' + id + 'HaloGrad)"/>' +

      '<g clip-path="url(#' + id + 'Disc)">' +
        surface('url(#' + id + 'Dark)', 'url(#' + id + 'MareDark)', '#080910', '#2b2d42') +
      '</g>' +

      '<g clip-path="url(#' + id + 'Disc)" mask="url(#' + id + 'Mask)">' +
        surface('url(#' + id + 'Lit)', 'url(#' + id + 'MareLit)', '#6f6a5f', '#fffdf6') +
      '</g>' +

      '<circle cx="200" cy="200" r="150" fill="none" stroke="rgba(255,255,255,0.12)"/>' +
    '</svg>';

  var path = document.getElementById(id + 'Path');
  var halo = document.getElementById(id + 'Halo');
  var phase = 0;

  function setPhase(value){
    phase = value;
    path.setAttribute('d', moonPath(value));
    halo.setAttribute('opacity', 0.08 + moonIllumination(value) * 0.4);
  }

  setPhase(options.phase || 0);

  return {
    setPhase: setPhase,
    getPhase: function(){
      return phase;
    }
  };
}
