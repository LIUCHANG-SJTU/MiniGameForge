// Douyin supplies GameGlobal before the official platform adapter is loaded.
GameGlobal.window = GameGlobal;
GameGlobal.tt = tt;
GameGlobal.canvas = GameGlobal.canvas || GameGlobal.__canvas || tt.createCanvas();
const screen = tt.getSystemInfoSync();
GameGlobal.innerWidth = screen.windowWidth;
GameGlobal.innerHeight = screen.windowHeight;
require('./libs/laya.core.js');
require('./libs/laya.adapter-bytedance.js');
require('./libs/laya.webgl_2D.js');
require('./catguard.js').start().catch(error => console.error('CatGuard LayaAir startup:', error));
