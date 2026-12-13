// WebGL2 resources owned by one standalone studio. No global pool, external files
// or synchronous framebuffer readback. A context loss hands the next paint to
// Canvas. Restoration reconstructs the immutable geometry and textures in place.
function studioGL(build, options = {}) {
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl2", {
    antialias: false, alpha: false, depth: true, stencil: false,
    preserveDrawingBuffer: false, ...options
  });
  if (!gl) return null;
  let scene, lost = false, disposed = false;
  const resources = [];
  const own = (value, remove) => {
    resources.push(() => gl[remove](value));
    return value;
  };
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const driver = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : "";
  const software = /swiftshader|llvmpipe|basic render|software/i.test(driver);
  function program(vertex, fragment) {
    const p = own(gl.createProgram(), "deleteProgram");
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, "#version 300 es\nprecision highp float;\n" + source);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join("\n"));
    }
    const u = {};
    for (let i=0; i<gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p,i).name;
      u[name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, name);
    }
    return {p,u};
  }
  function buffer(data, target=gl.ARRAY_BUFFER, usage=gl.STATIC_DRAW) {
    const b = own(gl.createBuffer(),"deleteBuffer");
    gl.bindBuffer(target,b);
    gl.bufferData(target, data, usage);
    return b;
  }
  function vao() {
    const v = own(gl.createVertexArray(),"deleteVertexArray");
    gl.bindVertexArray(v);
    return v;
  }
  function attributes(layout, start=0, divisor=0) {
    const stride=layout.reduce((a,b)=>a+b,0)*4;
    let offset=0;
    for (let i=0;i<layout.length;i++) {
      gl.enableVertexAttribArray(i+start);
      gl.vertexAttribPointer(i+start,layout[i],gl.FLOAT,false,stride,offset);
      if (divisor) gl.vertexAttribDivisor(i+start,divisor);
      offset+=layout[i]*4;
    }
  }
  function texture(unit, source, repeat=true, mip=true) {
    const t=own(gl.createTexture(),"deleteTexture");
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,t);
    const wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if (source) {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    }
    return t;
  }
  function destroy() {
    scene=null;
    if (!lost && !gl.isContextLost()) for (const remove of resources.reverse()) remove();
    resources.length=0;
  }
  function setup() {
    if (disposed) return;
    lost=false;
    try {
      scene=build({gl, surface, software, program, buffer, vao, attributes, texture, own});
    } catch (error) {
      console.warn("Studio renderer unavailable",error.message);
      destroy();
    }
  }
  surface.addEventListener("webglcontextlost",event=>{
    event.preventDefault();
    lost=true;
    destroy();
    window.dispatchEvent(new Event("studio-renderer-change"));
  });
  surface.addEventListener("webglcontextrestored",()=>{
    setup();
    window.dispatchEvent(new Event("studio-renderer-change"));
  });
  window.addEventListener("pagehide",event=>{
    if (!event.persisted) {disposed=true;destroy();}
  });
  setup();
  return {
    get ready(){return !!scene&&!gl.isContextLost()},
    software,
    draw(...args) {
      if (!scene||gl.isContextLost()) return null;
      return scene.draw(...args);
    }
  };
}
