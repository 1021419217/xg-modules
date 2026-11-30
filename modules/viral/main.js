// viralxxxporn.com（病毒式 XXX / OnlyFans 泄露）站源模块 · 小果影视 模块 API 1
//
//   列表  /zh/                      首页
//         /zh/latest-updates/{n}/   最新
//         /zh/categories/{slug}/{n}/   分类（456 个有效分类，见 CATEGORIES；1.9.0 全量接入）
//   搜索  /zh/search/{关键词}/        第 1 页
//         /zh/search/{关键词}/?from_videos={n}   第 n 页（实测翻页参数）
//   详情  /zh/video/{id}/{slug}/
//
// 详情页 flashvars 直接给 MP4：
//     video_alt_url  → 720p
//     video_alt_url2 → 1080p
//     video_url      → 480p
// 地址会 302 跳到 sextape.viralxxxporn.com，跟随之后 Range 正常（实测 206 video/mp4）。
// 游客可播，不需要登录。
// 模块函数必须同步。

const SITE = 'https://viralxxxporn.com';
const LOC = '/zh';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const HEADERS = {
  'User-Agent': UA,
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'zh-CN,zh;q=0.9',
  'Referer': SITE + LOC + '/'
};

// 1.8.8：接入站点分类索引全部分类（索引 5 页 + 首页独有，逐个验证有真实视频）。
// 排除未成年红线类目（teen / 18-year-old / babysitter / son）；乱伦（incesto）为成人虚构题材，1.8.9 加回；
// 站点中文多为机翻，明显离谱的改成合理中文名；空分类（24 个）不加入。
// 1.9.0：接入站点分类索引全量（34 页，每页 20 个，共 664 个分类）。
// 先按站点标注的视频数 >=50 筛选，再剔除未成年红线类目（teen / 18-year-old /
// babysitter / son / daughtertraining / boy / school-girl 等），最终 456 个有效分类。
// 站点无独立图片分类（/zh/photos/ 为 404），全部为视频。
// 之前 1.8.x 只抓到侧边栏固定的 16 个热门分类，是解析错误，1.9.0 已修正。
const CATEGORIES = [
  { id: 'latest', name: '最新' },
  { id: 'c-onlyfans', name: 'Onlyfans' },
  { id: 'c-shorts', name: '短裤' },
  { id: 'c-big-tits', name: '巨乳' },
  { id: 'c-nude', name: '裸体' },
  { id: 'c-blowjob', name: '口交' },
  { id: 'c-pussy', name: '阴部' },
  { id: 'c-titties', name: '巨乳' },
  { id: 'c-big-ass', name: '巨臀' },
  { id: 'c-fuck', name: '做爱' },
  { id: 'c-dildo', name: '假阳具' },
  { id: 'c-sex-tape', name: '自拍性爱' },
  { id: 'c-pov', name: '第一视角' },
  { id: 'c-babe', name: '宝贝' },
  { id: 'c-tease', name: '挑逗' },
  { id: 'c-masturbation', name: '自慰' },
  { id: 'c-fucking', name: '做爱' },
  { id: 'c-blonde', name: '金发' },
  { id: 'c-petite', name: '娇小' },
  { id: 'c-lingerie', name: '内衣' },
  { id: 'c-brunette', name: '棕色头发' },
  { id: 'c-tiktok', name: '抖音' },
  { id: 'c-riding', name: '骑乘' },
  { id: 'c-amateur', name: '业余爱好者' },
  { id: 'c-cumshot', name: '射精' },
  { id: 'c-sextape', name: '性爱录像带' },
  { id: 'c-latina', name: '拉丁裔' },
  { id: 'c-sluts', name: '荡妇' },
  { id: 'c-doggystyle', name: '狗狗式' },
  { id: 'c-solo', name: '单独' },
  { id: 'c-hardcore', name: '硬核' },
  { id: 'c-asian', name: '亚洲的' },
  { id: 'c-anal', name: '肛门的' },
  { id: 'c-bbc', name: 'BBC' },
  { id: 'c-creampie', name: '内射' },
  { id: 'c-cute', name: '可爱' },
  { id: 'c-instagram', name: 'Instagram' },
  { id: 'c-milf', name: 'MILF' },
  { id: 'c-fingering', name: '指法' },
  { id: 'c-threesome', name: '三人行' },
  { id: 'c-wet', name: '湿的' },
  { id: 'c-exclusive', name: '独家' },
  { id: 'c-shower', name: '淋浴' },
  { id: 'c-tight', name: '紧致' },
  { id: 'c-striptease', name: '脱衣舞' },
  { id: 'c-booty', name: '臀部' },
  { id: 'c-twitter', name: '推特' },
  { id: 'c-fansly', name: 'Fansly' },
  { id: 'c-facial', name: '面部' },
  { id: 'c-ppv', name: 'PPV' },
  { id: 'c-lesbian', name: '女同性恋' },
  { id: 'c-cowgirl', name: '女牛仔' },
  { id: 'c-youtube', name: '优酷' },
  { id: 'c-deepthroat', name: '深喉' },
  { id: 'c-verified-amateurs', name: '验证过的业余爱好者' },
  { id: 'c-handjob', name: '手淫' },
  { id: 'c-ebony', name: '黑人' },
  { id: 'c-wet-pussy', name: '湿润的阴道' },
  { id: 'c-american', name: '美国的' },
  { id: 'c-homemade', name: '自制' },
  { id: 'c-big-cock', name: '大公鸡' },
  { id: 'c-leaks', name: '泄漏' },
  { id: 'c-twitch', name: 'Twitch' },
  { id: 'c-fake-tits', name: '假胸部' },
  { id: 'c-cosplay', name: '角色扮演' },
  { id: 'c-nipples', name: '乳头' },
  { id: 'c-girl', name: '女孩' },
  { id: 'c-big-natural-tits', name: '大自然的乳房' },
  { id: 'c-outdoor', name: '户外' },
  { id: 'c-dildo-fucking', name: '用假阳具性交' },
  { id: 'c-pornstar', name: '色情明星' },
  { id: 'c-nude-tease', name: '裸露诱惑' },
  { id: 'c-orgasm', name: '高潮' },
  { id: 'c-tattooed', name: '纹身' },
  { id: 'c-topless', name: '裸露上身' },
  { id: 'c-twerking', name: '扭臀舞' },
  { id: 'c-redhead', name: '红发' },
  { id: 'c-anal-sex', name: '肛交' },
  { id: 'c-riding-dildo', name: '骑乘式假阳物' },
  { id: 'c-horny', name: '好色' },
  { id: 'c-couple', name: '情侣' },
  { id: 'c-public', name: '公共' },
  { id: 'c-thicc', name: '厚' },
  { id: 'c-small-ass', name: '小屁股' },
  { id: 'c-vibrator', name: '振动器' },
  { id: 'c-beautiful', name: '美丽的' },
  { id: 'c-pussy-licking', name: '舔阴' },
  { id: 'c-british', name: '英国的' },
  { id: 'c-fucking-dildo', name: '该死的假阳具' },
  { id: 'c-dick', name: '迪克' },
  { id: 'c-sloppy', name: '马虎' },
  { id: 'c-asmr', name: 'ASMR' },
  { id: 'c-dildo-masturbation', name: '假阳具自慰' },
  { id: 'c-cum-in-mouth', name: '在嘴里' },
  { id: 'c-long-hair', name: '长发' },
  { id: 'c-riding-cock', name: '骑乘' },
  { id: 'c-indian', name: '印度的' },
  { id: 'c-squirt', name: '喷射' },
  { id: 'c-car', name: '汽车' },
  { id: 'c-rough-sex', name: '粗暴的性行为' },
  { id: 'c-fingering-pussy', name: '手指在阴道' },
  { id: 'c-college', name: '大学' },
  { id: 'c-interracial', name: '跨种族' },
  { id: 'c-friend', name: '朋友' },
  { id: 'c-roleplay', name: '角色扮演' },
  { id: 'c-pussy-fingering', name: '阴道指插' },
  { id: 'c-ass-tease', name: '翘臀诱惑' },
  { id: 'c-bbw', name: 'BBW' },
  { id: 'c-squirting', name: '喷射' },
  { id: 'c-pawg', name: '团体' },
  { id: 'c-livestream', name: '直播' },
  { id: 'c-bathroom', name: '浴室' },
  { id: 'c-feet', name: '脚' },
  { id: 'c-step-fantasy', name: '步骤幻想' },
  { id: 'c-joi', name: 'JOI' },
  { id: 'c-bwc', name: 'BWC' },
  { id: 'c-girlfriend', name: '女朋友' },
  { id: 'c-mom', name: '妈妈' },
  { id: 'c-role-play', name: '角色扮演' },
  { id: 'c-boyfriend', name: '男朋友' },
  { id: 'c-eat', name: '口交' },
  { id: 'c-toys', name: '玩具' },
  { id: 'c-compilation', name: '汇编' },
  { id: 'c-shaved', name: '剃毛' },
  { id: 'c-egirls', name: '电子女孩' },
  { id: 'c-curvy', name: '曲线美' },
  { id: 'c-suck', name: '吸' },
  { id: 'c-oiled', name: '涂油的' },
  { id: 'c-massage', name: '按摩' },
  { id: 'c-fishnet', name: '鱼网' },
  { id: 'c-colombian', name: '哥伦比亚的' },
  { id: 'c-verified-models', name: '验证过的模型' },
  { id: 'c-gym', name: '健身房' },
  { id: 'c-shower-nude', name: '裸体淋浴' },
  { id: 'c-sextapes', name: '性爱录像带' },
  { id: 'c-bathtub', name: '浴缸' },
  { id: 'c-youtuber', name: 'YouTuber' },
  { id: 'c-stockings', name: '长袜' },
  { id: 'c-oil', name: '涂油' },
  { id: 'c-yoga', name: '瑜伽' },
  { id: 'c-cum-swallow', name: '吞下精液' },
  { id: 'c-fetish', name: '恋物癖' },
  { id: 'c-female-orgasm', name: '女性高潮' },
  { id: 'c-snapchat', name: 'Snapchat' },
  { id: 'c-beach', name: '海滩' },
  { id: 'c-daddy', name: '爸爸' },
  { id: 'c-boobbounce', name: '蹦蹦跳跳' },
  { id: 'c-butt-plug', name: '肛塞' },
  { id: 'c-holes', name: '孔' },
  { id: 'c-pink', name: '粉色的' },
  { id: 'c-deep', name: '深的' },
  { id: 'c-maid', name: '女佣' },
  { id: 'c-try-on-haul', name: '试穿分享' },
  { id: 'c-fuck-machine', name: '性爱机器' },
  { id: 'c-morning', name: '早晨' },
  { id: 'c-men', name: '男人' },
  { id: 'c-moaning', name: '呻吟' },
  { id: 'c-naughty', name: '淘气' },
  { id: 'c-australian', name: '澳大利亚' },
  { id: 'c-skirt', name: '裙子' },
  { id: 'c-tattoo', name: '纹身' },
  { id: 'c-hairy', name: '毛茸茸的' },
  { id: 'c-nurse', name: '护士' },
  { id: 'c-orgy', name: '狂欢' },
  { id: 'c-dress', name: '裙子' },
  { id: 'c-cosplay-porn', name: '角色扮演色情' },
  { id: 'c-inside', name: '里面' },
  { id: 'c-small', name: '小的' },
  { id: 'c-reverse-cowgirl', name: '反向骑乘式' },
  { id: 'c-foursome', name: '四人组' },
  { id: 'c-pussy-cum', name: '猫的精液' },
  { id: 'c-solo-female', name: '单身女性' },
  { id: 'c-sucking-dildo', name: '吸吮假阳具' },
  { id: 'c-creamy-pussy', name: '奶油小猫' },
  { id: 'c-hairy-pussy', name: '多毛的阴部' },
  { id: 'c-italian', name: '意大利语' },
  { id: 'c-night', name: '夜晚' },
  { id: 'c-tight-pussy', name: '紧致的阴道' },
  { id: 'c-slutty', name: '淫荡的' },
  { id: 'c-bath', name: '浴缸' },
  { id: 'c-closeup', name: '特写' },
  { id: 'c-german', name: '德语' },
  { id: 'c-tiny', name: '微小的' },
  { id: 'c-ppvs', name: '聚维酮' },
  { id: 'c-passionate', name: '热情的' },
  { id: 'c-big-nipples', name: '大乳头' },
  { id: 'c-perfect-body', name: '完美身材' },
  { id: 'c-lick', name: '舔' },
  { id: 'c-piercing', name: '穿孔' },
  { id: 'c-pink-pussy', name: '粉红小穴' },
  { id: 'c-caught', name: '被抓到' },
  { id: 'c-bigasses', name: '大屁股' },
  { id: 'c-tongue', name: '舌头' },
  { id: 'c-dancing', name: '舞蹈' },
  { id: 'c-chubby', name: '胖乎乎的' },
  { id: 'c-thong', name: '丁字裤' },
  { id: 'c-freeuse', name: '随意使用' },
  { id: 'c-party', name: '派对' },
  { id: 'c-ukrainian', name: '乌克兰' },
  { id: 'c-strap-on', name: '绑上' },
  { id: 'c-brazilian', name: '巴西的' },
  { id: 'c-step-mom', name: '继母' },
  { id: 'c-sweet', name: '甜的' },
  { id: 'c-solo-masturbation', name: '独自手淫' },
  { id: 'c-feet-fetish', name: '脚癖' },
  { id: 'c-work', name: '工作' },
  { id: 'c-spanking', name: '打屁股' },
  { id: 'c-mexicana', name: '墨西哥' },
  { id: 'c-sex-machine', name: '性爱机器' },
  { id: 'c-stepmom', name: '继母' },
  { id: 'c-legs', name: '腿' },
  { id: 'c-gangbang', name: '群交' },
  { id: 'c-reality', name: '现实' },
  { id: 'c-goth', name: '哥特' },
  { id: 'c-arab', name: '阿拉伯' },
  { id: 'c-twins', name: '双胞胎' },
  { id: 'c-wild', name: '荒野' },
  { id: 'c-step', name: '步' },
  { id: 'c-casting', name: '选角' },
  { id: 'c-double-penetration', name: '双重插入' },
  { id: 'c-bounce', name: '弹跳' },
  { id: 'c-bondage', name: '束缚' },
  { id: 'c-stripping', name: '脱衣舞' },
  { id: 'c-upherbutt', name: '肛交' },
  { id: 'c-bdsm', name: 'BDSM' },
  { id: 'c-nsfw', name: 'NSFW' },
  { id: 'c-verified-couples', name: '验证过的情侣' },
  { id: 'c-old', name: '老的' },
  { id: 'c-footjob', name: '足部工作' },
  { id: 'c-lesbian-play', name: '女同性恋游戏' },
  { id: 'c-teacher', name: '教师' },
  { id: 'c-categories', name: '类别' },
  { id: 'c-gothsluts', name: '哥特荡妇' },
  { id: 'c-fingers', name: '手指' },
  { id: 'c-dirty', name: '肮脏的' },
  { id: 'c-seduction', name: '诱惑' },
  { id: 'c-mature', name: '成熟' },
  { id: 'c-thai', name: '泰语' },
  { id: 'c-escort', name: '护送' },
  { id: 'c-cheerleader', name: '拉拉队员' },
  { id: 'c-hole', name: '洞' },
  { id: 'c-stacked', name: '堆叠' },
  { id: 'c-tattooed-women', name: '纹身女性' },
  { id: 'c-roommate', name: '室友' },
  { id: 'c-office', name: '办公室' },
  { id: 'c-student', name: '学生' },
  { id: 'c-throat', name: '喉' },
  { id: 'c-desi', name: '德西' },
  { id: 'c-submissive', name: '顺从' },
  { id: 'c-kitchen', name: '厨房' },
  { id: 'c-couch', name: '长椅' },
  { id: 'c-jerk-off-instructions', name: '手淫说明' },
  { id: 'c-webcam', name: '网络摄像头' },
  { id: 'c-curves', name: '曲线' },
  { id: 'c-vertical-video', name: '竖屏视频' },
  { id: 'c-rubbing', name: '擦' },
  { id: 'c-celebrity', name: '名人' },
  { id: 'c-flashing', name: '闪光' },
  { id: 'c-tranny', name: '跨性别者' },
  { id: 'c-fitness', name: '健身' },
  { id: 'c-fat', name: '胖的' },
  { id: 'c-eating-pussy', name: '吃猫' },
  { id: 'c-blue', name: '蓝色的' },
  { id: 'c-pregnant', name: '怀孕' },
  { id: 'c-fuckdoll', name: '性玩偶' },
  { id: 'c-short-hair', name: '短发' },
  { id: 'c-fake', name: '仿拍' },
  { id: 'c-korean', name: '韩语' },
  { id: 'c-solo-girl', name: '单身女孩' },
  { id: 'c-chinese', name: '中文' },
  { id: 'c-hair', name: '头发' },
  { id: 'c-seethru', name: '透明' },
  { id: 'c-clothes', name: '衣服' },
  { id: 'c-reverse', name: '撤销' },
  { id: 'c-athletic', name: '运动' },
  { id: 'c-creampies', name: '奶油派' },
  { id: 'c-secretary', name: '秘书' },
  { id: 'c-feetinyourface', name: '脚踏你的脸' },
  { id: 'c-nipple-slip', name: '乳头滑落' },
  { id: 'c-bubble-butt', name: '翘臀' },
  { id: 'c-naked-yoga', name: '裸瑜伽' },
  { id: 'c-doll', name: '玩具娃娃' },
  { id: 'c-eating', name: '吃' },
  { id: 'c-cum-on-tits', name: '射在乳房上' },
  { id: 'c-balls', name: '球' },
  { id: 'c-plug', name: '插头' },
  { id: 'c-first-time', name: '第一次' },
  { id: 'c-baby', name: '婴儿' },
  { id: 'c-stepbrother', name: '继兄' },
  { id: 'c-blacktittyworld', name: '黑乳世界' },
  { id: 'c-whore', name: '妓女' },
  { id: 'c-milk', name: '牛奶' },
  { id: 'c-see-through-lingerie', name: '透视内衣' },
  { id: 'c-stretching', name: '拉伸' },
  { id: 'c-position', name: '体位' },
  { id: 'c-came', name: '来' },
  { id: 'c-foot-fetish', name: '脚癖' },
  { id: 'c-uncensored', name: '未删减版' },
  { id: 'c-influencer', name: '网红' },
  { id: 'c-outside', name: '外面' },
  { id: 'c-innie', name: '内凹' },
  { id: 'c-watching', name: '观看' },
  { id: 'c-eyes', name: '眼睛' },
  { id: 'c-incesto', name: '乱伦' },
  { id: 'c-downblouse', name: '低胸装' },
  { id: 'c-christmas', name: '圣诞节' },
  { id: 'c-face-sitting', name: '坐在脸上' },
  { id: 'c-midget', name: '侏儒' },
  { id: 'c-pantyhose', name: '连裤袜' },
  { id: 'c-giant', name: '巨大的' },
  { id: 'c-amateurcouple', name: '业余情侣' },
  { id: 'c-boobies', name: '乳房' },
  { id: 'c-raw', name: '生的' },
  { id: 'c-virgin', name: '处女' },
  { id: 'c-fitgirl', name: 'Fitgirl' },
  { id: 'c-fucking-machine', name: '性爱机器' },
  { id: 'c-actress', name: '女演员' },
  { id: 'c-squirts', name: '喷射' },
  { id: 'c-cream', name: '奶油' },
  { id: 'c-house', name: '房子' },
  { id: 'c-group-sex', name: '群交' },
  { id: 'c-oilporn', name: '油腻色情' },
  { id: 'c-ageplay', name: '角色扮演' },
  { id: 'c-breeding', name: 'BREEDING' },
  { id: 'c-homemadexxx', name: '自制xxx' },
  { id: 'c-canadian', name: '加拿大' },
  { id: 'c-nerdy', name: '书呆子' },
  { id: 'c-swallow', name: '吞' },
  { id: 'c-czech', name: '捷克语' },
  { id: 'c-homesex', name: '家庭性爱' },
  { id: 'c-knees', name: '膝盖' },
  { id: 'c-walk', name: '走' },
  { id: 'c-try-on', name: '试穿' },
  { id: 'c-perky', name: '活泼' },
  { id: 'c-princess', name: '公主' },
  { id: 'c-straight', name: '直的' },
  { id: 'c-live', name: '居住' },
  { id: 'c-vagina', name: '阴道' },
  { id: 'c-women', name: '女性' },
  { id: 'c-hentai', name: '情色动画' },
  { id: 'c-anal-play', name: '肛交' },
  { id: 'c-touch', name: '触碰' },
  { id: 'c-banned-instagram-model', name: '被禁止的Instagram模特' },
  { id: 'c-clit', name: '阴蒂' },
  { id: 'c-voyeur', name: '偷窥者' },
  { id: 'c-tinder', name: '探探' },
  { id: 'c-machine', name: '机器' },
  { id: 'c-workout', name: '锻炼' },
  { id: 'c-fan', name: '扇子' },
  { id: 'c-spank', name: '打屁股' },
  { id: 'c-leggings', name: '绑腿' },
  { id: 'c-messy', name: '凌乱' },
  { id: 'c-costume', name: '戏服' },
  { id: 'c-rimming', name: '肛门舔舐' },
  { id: 'c-shirt', name: '衬衫' },
  { id: 'c-tanned', name: '晒黑的' },
  { id: 'c-upskirt', name: '裙子下' },
  { id: 'c-pants', name: '裤子' },
  { id: 'c-massive', name: '大量的' },
  { id: 'c-squeezing', name: '挤压' },
  { id: 'c-butthole', name: '肛门' },
  { id: 'c-high-heels', name: '高跟鞋' },
  { id: 'c-european', name: '欧洲的' },
  { id: 'c-miniskirt', name: '超短裙' },
  { id: 'c-sisters', name: '姐妹' },
  { id: 'c-glory-hole', name: '荣耀洞' },
  { id: 'c-filipina', name: '菲律宾' },
  { id: 'c-tightdresses', name: '紧身连衣裙' },
  { id: 'c-begging', name: '乞讨' },
  { id: 'c-venezuelan', name: '委内瑞拉人' },
  { id: 'c-water', name: '水' },
  { id: 'c-gagging', name: '窒息' },
  { id: 'c-chaturbate', name: 'Chaturbate' },
  { id: 'c-thighs', name: '大腿' },
  { id: 'c-birthday', name: '生日' },
  { id: 'c-sperm', name: '精子' },
  { id: 'c-asiannsfw', name: 'Asiannsfw' },
  { id: 'c-great', name: '精选' },
  { id: 'c-moans', name: '呻吟' },
  { id: 'c-working', name: '工作' },
  { id: 'c-titsjob', name: '乳交' },
  { id: 'c-husband', name: '丈夫' },
  { id: 'c-titjob', name: '乳交' },
  { id: 'c-slave', name: '奴隶' },
  { id: 'c-innocent', name: '清白的' },
  { id: 'c-cougar', name: '美洲狮' },
  { id: 'c-porn-actress', name: '色情演员' },
  { id: 'c-kisses', name: '接吻' },
  { id: 'c-smile', name: '微笑' },
  { id: 'c-nudes2', name: '裸体' },
  { id: 'c-argentinian', name: '阿根廷人' },
  { id: 'c-penetration', name: '渗透' },
  { id: 'c-photoshoot', name: '摄影' },
  { id: 'c-backview', name: '背面' },
  { id: 'c-muscle', name: '肌肉' },
  { id: 'c-titfuck', name: '乳交' },
  { id: 'c-mirror-selfie', name: '镜子自拍' },
  { id: 'c-rimjob', name: '口交' },
  { id: 'c-strapon', name: '假阳具' },
  { id: 'c-cheatingwives', name: '出轨的妻子' },
  { id: 'c-mistress', name: '女主人' },
  { id: 'c-sexygirl', name: '辣妹' },
  { id: 'c-fisting', name: '拳交' },
  { id: 'c-anime', name: '日本动画片' },
  { id: 'c-pick-up', name: '取货' },
  { id: 'c-nude-youtuber', name: '裸体YouTuber' },
  { id: 'c-titty-drop', name: '胸部下落' },
  { id: 'c-dark', name: '黑暗的' },
  { id: 'c-spit', name: '吐' },
  { id: 'c-pillow', name: '枕头' },
  { id: 'c-blow', name: '吹' },
  { id: 'c-brasileira', name: '巴西' },
  { id: 'c-punkgirls', name: '朋克女孩' },
  { id: 'c-girlsinleggings', name: '穿紧身裤的女孩' },
  { id: 'c-bigbrownareolas', name: '大棕色乳晕' },
  { id: 'c-worship', name: '崇拜' },
  { id: 'c-changingrooms', name: '更衣室' },
  { id: 'c-saggy', name: '下垂' },
  { id: 'c-stroking', name: '抚摸' },
  { id: 'c-harder', name: '更难' },
  { id: 'c-cumslut', name: '精液荡妇' },
  { id: 'c-dp', name: 'DP' },
  { id: 'c-puta', name: '西语辣妹' },
  { id: 'c-brownchickswhitedicks', name: '棕鸡白鸡' },
  { id: 'c-armpit', name: '腋窝' },
  { id: 'c-balcony', name: '阳台' },
  { id: 'c-stepsister', name: '继妹' },
  { id: 'c-old-man', name: '老头' },
  { id: 'c-goddess', name: '女神' },
  { id: 'c-biggerthanyouthought', name: '比你想象的还要大' },
  { id: 'c-park', name: '公园' },
  { id: 'c-phatpussy', name: '肥猫' },
  { id: 'c-nylon', name: '尼龙' },
  { id: 'c-training', name: '训练' },
  { id: 'c-camel-toe', name: '骆驼趾' },
  { id: 'c-heels', name: '高跟鞋' },
  { id: 'c-behind-sex', name: '性背后' },
  { id: 'c-giant-dildo', name: '巨型假阳具' },
  { id: 'c-huge-load', name: '巨大的负荷' },
  { id: 'c-smoking', name: '吸烟' },
  { id: 'c-irish', name: '爱尔兰' },
  { id: 'c-exposed', name: '裸露' },
  { id: 'c-publicnudity', name: '公共场合裸露' },
  { id: 'c-handcuffed', name: '手铐' },
  { id: 'c-vertical', name: '垂直的' },
  { id: 'c-collared', name: '领子' },
  { id: 'c-sexy-youtuber', name: '性感的YouTuber' },
  { id: 'c-touching', name: '接触' },
  { id: 'c-shake', name: '摇' },
  { id: 'c-views', name: '热门' },
  { id: 'c-undressing', name: '脱衣' },
  { id: 'c-chocolate', name: '黑人' },
  { id: 'c-strap', name: '绑带' },
  { id: 'c-braless', name: '无内衣' },
  { id: 'c-sneaky', name: '偷拍' },
  { id: 'c-cat', name: '猫女' },
  { id: 'c-tall', name: '高挑' },
];

function clean(s) {
  return String(s == null ? '' : s)
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, function (_m, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (_m, d) { return String.fromCharCode(parseInt(d, 10)); })
    .trim();
}

function get(path, allow404) {
  const url = path.indexOf('http') === 0 ? path : SITE + path;
  const res = host.fetch({ method: 'GET', url: url, headers: HEADERS });
  if (res.status === 429) throw new Error('ViralXXX 限流了，等 1~2 分钟再试');
  // 搜索翻过末页站点返回 404，此时当作空页处理，不要抛错打断加载。
  if (res.status === 404 && allow404) return '';
  if (res.status < 200 || res.status >= 300) throw new Error('ViralXXX 返回 HTTP ' + res.status);
  return res.body || '';
}

// 卡片（首页用 .vx-card，列表页用 .vx-th item，但都有 a.vx-media + img.vx-img）：
//   <a class="vx-media" href="https://viralxxxporn.com/zh/video/553583/slug/" title="…">
//     <img class="vx-img" src="https://imgcdn.viralxxxporn.com/…/800x450/2.jpg" alt="…">
function shrinkCover(url) {
  return String(url || '').replace('/800x450/', '/320x180/');
}

function parseCards(html) {
  const out = [];
  const seen = {};
  const re = /href="https:\/\/viralxxxporn\.com\/zh\/video\/(\d+)\/([^"\/]+)\/"/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = 'video/' + m[1] + '/' + m[2];
    if (seen[id]) continue;
    seen[id] = 1;
    const chunk = html.substring(m.index, m.index + 1200);
    const img = chunk.match(/<img[^>]+src="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp))"/i);
    const alt = chunk.match(/<img[^>]+alt="([^"]*)"/i) || chunk.match(/title="([^"]*)"/i);
    // 卡片上的时长与清晰度：<div class="vx-duration">2:25:55</div>
    //                    <span class="vx-sticky is-2k">1080p</span>
    const dur = chunk.match(/class="vx-duration"[^>]*>([^<]{2,12})</i);
    const hd = chunk.match(/class="vx-sticky[^"]*"[^>]*>([^<]{1,10})</i);
    out.push({
      sourceId: id,
      title: alt ? clean(alt[1]) : m[2].replace(/-/g, ' '),
      cover: img ? shrinkCover(img[1]) : '',
      duration: dur ? clean(dur[1]) : '',
      badge: hd ? clean(hd[1]) : ''
    });
  }
  return out;
}

function listPath(category, page) {
  const n = Number(page || 1) < 1 ? 1 : Number(page || 1);
  const tail = n > 1 ? n + '/' : '';
  if (category && category.indexOf('c-') === 0) return LOC + '/categories/' + category.slice(2) + '/' + tail;
  return LOC + '/latest-updates/' + tail;
}

function toDrama(item) {
  const title = item.title || item.sourceId;
  const drama = {
    id: host.dramaId(item.sourceId),
    source: host.source,
    sourceId: item.sourceId,
    title: title,
    name: title,
    desc: '',
    intro: '',
    cover: item.cover || '',
    totalEpisode: 1
  };
  if (item.duration) drama.durationText = item.duration;
  if (item.badge) drama.badge = item.badge;
  if (item.tags && item.tags.length) drama.tags = item.tags;
  return drama;
}

function detailKey(sourceId) {
  const m = String(sourceId || '').match(/^video\/(\d+)\/([^\/]+)$/);
  if (!m) throw new Error('视频 ID 无效');
  return { id: m[1], slug: m[2], path: LOC + '/video/' + m[1] + '/' + m[2] + '/' };
}

// flashvars 里的三档清晰度；720p 优先（起播快），1080p / 480p 作为备选
function pickStreams(html) {
  const out = [];
  function take(name, re) {
    const m = html.match(re);
    if (m && m[1] && /^https?:/.test(m[1])) {
      const u = m[1].replace(/&amp;/g, '&');
      if (!out.some(function (x) { return x.url === u; })) out.push({ name: name, url: u });
    }
  }
  take('720p', /video_alt_url:\s*'([^']+)'/);
  take('1080p', /video_alt_url2:\s*'([^']+)'/);
  take('480p', /video_url:\s*'([^']+)'/);
  return out;
}

module.exports = {
  validCategory(category) {
    return !category || CATEGORIES.some(function (entry) { return entry.id === category; });
  },

  categories() {
    return CATEGORIES;
  },

  catalogPage(page, category) {
    if (!this.validCategory(category)) throw new Error('没有分类 ' + category);
    const items = parseCards(get(listPath(category, page))).map(toDrama);
    return { items: items, hasMore: items.length >= 12 };
  },

  search(page, query) {
    const kw = clean(query || '');
    if (!kw) return { items: [], hasMore: false };
    const n = Number(page || 1) < 1 ? 1 : Number(page || 1);
    // 站点搜索是 KVS AJAX 分页：?from_videos=2 即第 2 页（实测与第 1 页零重叠）。
    // 末尾超出总页数会返回 404，get 的 allow404 让它退化成空页。
    const path = LOC + '/search/' + encodeURIComponent(kw) + '/' + (n > 1 ? '?from_videos=' + n : '');
    const html = get(path, true);
    const items = parseCards(html).map(toDrama);
    // 精确判断下一页：末页 HTML 里没有指向 n+1 的分页按钮（也没有可用的 next）。
    const nextRe = new RegExp(
      'class="vx-page-btn"[^>]*data-parameters="[^"]*from_videos\\+from_albums:' + (n + 1) + '"'
    );
    const hasMore = items.length > 0 && nextRe.test(html);
    return { items: items, hasMore: hasMore };
  },

  detail(sourceId) {
    const info = detailKey(sourceId);
    const html = get(info.path);

    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    let title = h1 ? clean(h1[1]) : '';
    if (!title) {
      const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/);
      title = t ? clean(t[1]).replace(/^免费观看/, '').replace(/！$/, '') : info.slug;
    }
    const og = html.match(/property="og:image"[^>]*content="([^"]+)"/);
    const desc = html.match(/name="description"[^>]*content="([^"]*)"/);

    const drama = toDrama({ sourceId: sourceId, title: title, cover: og ? shrinkCover(og[1]) : '' });
    drama.desc = desc ? clean(desc[1]).substring(0, 200) : '';

    // 页面有多个 ld+json 块（WebSite/Organization 在第一块，VideoObject 在后面），
    // 必须全部遍历，只抓第一块会拿到没有 VideoObject 的导航结构。
    var videoLd = null;
    var ldPattern = /<script type="application\/ld\+json">\s*(\{[\s\S]*?\})\s*<\/script>/g;
    var ldMatch;
    while ((ldMatch = ldPattern.exec(html)) !== null && !videoLd) {
      try {
        var graph = JSON.parse(ldMatch[1])['@graph'] || [];
        for (var gi = 0; gi < graph.length; gi++) {
          if (graph[gi]['@type'] === 'VideoObject') { videoLd = graph[gi]; break; }
        }
      } catch (_) {}
    }
  if (videoLd) {
    var iso = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(String(videoLd.duration || ''));
    if (iso) {
      var pad = function (n) { return n < 10 ? '0' + n : String(n); };
      var hh = Number(iso[1] || 0), mm = Number(iso[2] || 0), ss = Number(iso[3] || 0);
      drama.durationText = hh > 0 ? hh + ':' + pad(mm) + ':' + pad(ss) : mm + ':' + pad(ss);
    }
    var uploaded = String(videoLd.uploadDate || videoLd.datePublished || '').match(/\d{4}-\d{2}-\d{2}/);
    if (uploaded) drama.onlineDate = uploaded[0];
    var ldActors = Array.isArray(videoLd.actor) ? videoLd.actor : [];
    var actors = [];
    for (var ai = 0; ai < ldActors.length && actors.length < 8; ai++) {
      var name = clean(ldActors[ai] && ldActors[ai].name);
      if (name && actors.indexOf(name) < 0) actors.push(name);
    }
    if (actors.length > 0) drama.actors = actors;
  }

  // 两个可点的人物入口（用户实测需求：点发布者看到的是杂乱混剪，想看同演员
  // 必须点演员入口）。网页上演员在发布者下方，两者是不同实体：
  //   * 演员 = 模型区「模型:」/zh/models/{slug}/  → 同演员作品（主作者入口）
  //   * 发布者 = 上传者 /zh/members/{id}/         → 第二入口，塞进 meta 由详情页读
  // App 只有一个 author 三件套 + 一个 author() 函数，所以用 ID 前缀区分：
  //   model:{slug}  → author() 抓 /models/{slug}/
  //   member:{id}   → author() 抓 /members/{id}/
  var memberName = '';
  var memberId = '';
  var memberLine = /href="[^"]*\/members\/([0-9]+)\/"[^>]*class="vx-name"[^>]*>\s*([^<]{1,60}?)\s*<\/a>/.exec(html);
  if (memberLine) {
    memberId = memberLine[1];
    memberName = clean(memberLine[2]);
  }
  if (memberName === '') {
    var ava = /href="[^"]*\/members\/([0-9]+)\/"[^>]*class="vx-ava"[^>]*aria-label="([^"]*)"/.exec(html);
    if (ava) {
      memberId = ava[1];
      memberName = clean(ava[2].replace(/\s*profile\s*$/i, ''));
    }
  }

  // 演员（模型）从「模型:」信息区解析，限制在该 <ul> 内，避免抓到相关推荐里的模型。
  var modelName = '';
  var modelSlug = '';
  var modelZone = html.match(/<h3 class="vx-name-thumb">\s*模型\s*:?\s*<\/h3>[\s\S]{0,1500}?<ul class="vx-list-thumb">([\s\S]*?)<\/ul>/);
  if (modelZone) {
    var modelLine = /href="[^"]*\/models\/([a-z0-9-]+)\/"[^>]*class="vx-name"[^>]*>\s*([^<]{1,60}?)\s*<\/a>/.exec(modelZone[1]);
    if (modelLine) {
      modelSlug = modelLine[1];
      modelName = clean(modelLine[2]);
    }
    if (modelName === '') {
      var modelAva = /href="[^"]*\/models\/([a-z0-9-]+)\/"[^>]*class="vx-ava"[^>]*aria-label="([^"]*)"/.exec(modelZone[1]);
      if (modelAva) {
        modelSlug = modelAva[1];
        modelName = clean(modelAva[2].replace(/\s*profile\s*$/i, ''));
      }
    }
  }

  if (modelName !== '' && modelSlug !== '') {
    // 主入口 = 演员：author 三件套指向模型作品集，点进去是同演员作品。
    drama.author = modelName;
    drama.authorId = 'model:' + modelSlug;
    drama.authorUrl = SITE + LOC + '/models/' + modelSlug + '/';
    // 发布者退到第二入口：塞进 meta，由详情页第二个胶囊读取（id 用 member: 前缀）。
    if (memberName !== '' && memberId !== '') {
      drama.xgUploaderName = memberName;
      drama.xgUploaderId = 'member:' + memberId;
    }
  } else if (memberName !== '' && memberId !== '') {
    // 没有演员信息时回退：主入口仍是发布者。
    drama.author = memberName;
    drama.authorId = 'member:' + memberId;
    drama.authorUrl = SITE + LOC + '/members/' + memberId + '/';
  }

    // 信息区（铁律 4 第 2 级）：<h3 class="vx-name-thumb">标签:</h3> 后面的 vx-list-tags。
    // 注意 a 标签文本两侧缩进空白可达 30+ 字符，跨度不能用 {1,40}，用 [^<] 非标签字符。
    var tagsZone = html.match(/<h3 class="vx-name-thumb">\s*标签\s*:?\s*<\/h3>[\s\S]{0,2000}?<ul class="vx-list-tags">([\s\S]*?)<\/ul>/);
    if (tagsZone) {
      var tags = [];
      var tagRe = /<a\s[^>]*>\s*([^<]{1,80}?)\s*<\/a>/g;
      var tagM;
      while ((tagM = tagRe.exec(tagsZone[1])) !== null && tags.length < 12) {
        var tag = clean(tagM[1]);
        if (tag && tags.indexOf(tag) < 0) tags.push(tag);
      }
      if (tags.length > 0) drama.tags = tags;
    }

    // 详情页已经打开了：顺手把时长和文件大小缓存好，播放时就不用再请求。
    try {
      host.cacheSet('streams:' + info.id, JSON.stringify(pickStreams(html)), 30 * 60 * 1000);

      let ms = 0;
      const dur = html.match(/property="video:duration"[^>]*content="(\d+)"/);
      if (dur) ms = Number(dur[1] || 0) * 1000;
      if (!ms) {
        const iso = html.match(/"duration"\s*:\s*"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"/);
        if (iso) ms = ((Number(iso[1] || 0) * 3600) + (Number(iso[2] || 0) * 60) + Number(iso[3] || 0)) * 1000;
      }
      if (ms > 0) host.cacheSet('duration:' + info.id, String(ms), 30 * 60 * 1000);

      // 记录这个视频有哪些清晰度（flashvars 里有 video_alt_url2 = 有 1080p）
      const names = pickStreams(html).map(function (s) { return s.name; });
      host.cacheSet('tiers:' + info.id, names.join(','), 30 * 60 * 1000);
      const tier = '_720p';

      // 取文件总大小（用 Range: bytes=0-0，只回 1 字节，比 HEAD 稳）
      const m = info.id;
      const band = String(Math.floor(Number(m) / 1000) * 1000);
      const probeUrl = 'https://sextape.viralxxxporn.com/contents/videos/' + band + '/' + m + '/' + m + tier + '.mp4';
      const res = host.fetch({ method: 'GET', url: probeUrl, headers: { 'User-Agent': UA, 'Range': 'bytes=0-0' } });
      const h = res.headers || {};
      const range = (h['content-range'] || h['Content-Range'] || [''])[0] || '';
      let len = Number((range.match(/\/(\d+)\s*$/) || [])[1] || 0);
      if (!len) len = Number((h['content-length'] || h['Content-Length'] || ['0'])[0] || 0);
      if (len > 1) host.cacheSet('size:' + info.id, String(len), 30 * 60 * 1000);
    } catch (e) { /* 忽略：拿不到就退回整段播放 */ }

    const page = SITE + info.path;
    return {
      drama: drama,
      chapters: [{
        id: host.chapterId(sourceId, 'video'),
        source: host.source,
        title: title || '正片',
        currentEpisode: 1,
        pageUrl: page,
        referer: page
      }]
    };
  },

  author(authorId, authorName, page) {
    // 两个入口共用这个函数，靠 ID 前缀区分（detail() 里写入 authorId）：
    //   model:{slug}  → /zh/models/{slug}/  演员作品集（同演员，实测 12 部）
    //   member:{id}   → /zh/members/{id}/   上传者作品集（实测混杂多个演员）
    // 纯数字（旧版本缓存）一律当 member。两个页面都一次返回全部视频，无分页。
    const raw = String(authorId == null ? '' : authorId).trim();
    const n = Number(page || 1) < 1 ? 1 : Number(page || 1);
    if (n > 1) return { items: [], hasMore: false };
    var path = '';
    var key = '';
    if (raw.indexOf('model:') === 0) {
      key = raw.slice(6);
      if (/^[a-z0-9-]+$/.test(key)) path = LOC + '/models/' + key + '/';
    } else if (raw.indexOf('member:') === 0) {
      key = raw.slice(7).replace(/[^0-9]/g, '');
      if (key) path = LOC + '/members/' + key + '/';
    } else {
      key = raw.replace(/[^0-9]/g, '');
      if (key) path = LOC + '/members/' + key + '/';
    }
    if (!path) return { items: [], hasMore: false };
    const html = get(path);
    const name = clean(authorName || '');
    const items = parseCards(html).map(function (it) {
      const d = toDrama(it);
      if (name) {
        d.author = name;
        d.authorId = raw;
      }
      return d;
    });
    return { items: items, hasMore: false };
  },

  resolveMedia(task) {
    // DramaID 形如 "viral:video/<id>/<slug>"；Chapter.ID 形如 "viral:video/<id>/<slug>:video"
    let sourceId = '';
    const prefix = host.source + ':';
    if (task && typeof task.dramaId === 'string' && task.dramaId.indexOf(prefix) === 0) {
      sourceId = task.dramaId.slice(prefix.length);
    }
    if (!sourceId && task && task.chapter && task.chapter.id) {
      const parts = String(task.chapter.id).split(':');
      if (parts.length >= 2) sourceId = parts.slice(1, parts.length - 1).join(':');
    }
    const info = detailKey(sourceId);
    const page = SITE + info.path;
    const vid = info.id;

    // 播放地址优先用详情页 flashvars 的真实地址（detail 已缓存 'streams:'）。
    // 不能再按 id 硬拼 sextape CDN 直链：部分视频没有 720p 档（如 237457 只有
    // 480p+1080p），拼出来的 _720p.mp4 直接 404；网页播放走的是 get_file 带token 链接。
    let streamUrl = '';
    try {
      const cached = host.cacheGet('streams:' + vid);
      if (cached) {
        const list = JSON.parse(cached);
        if (Array.isArray(list)) {
          // video_alt_url(中档，多数是 720p) 优先，其次 alt2，最后 url(基础档)
          const order = list.slice().sort(function (a, b) {
            const rank = { '720p': 0, '1080p': 1, '480p': 2 };
            return (rank[a.name] !== undefined ? rank[a.name] : 9) - (rank[b.name] !== undefined ? rank[b.name] : 9);
          });
          if (order.length > 0 && /^https?:/.test(order[0].url)) streamUrl = order[0].url;
        }
      }
    } catch (e) { streamUrl = ''; }

    // 无缓存（用户直接从历史记录进播放）→ 现抓详情页解析 flashvars，token 保证新鲜
    if (streamUrl === '') {
      try {
        const html = get(info.path);
        const list = pickStreams(html);
        if (list.length > 0) {
          streamUrl = list[0].url;
          try { host.cacheSet('streams:' + vid, JSON.stringify(list), 10 * 60 * 1000); } catch (e) {}
        }
      } catch (e) { /* 落到兜底 */ }
    }

    // 兜底：flashvars 也没有（极少）才按 id 规律拼 CDN 直链
    if (streamUrl === '') {
      const band = String(Math.floor(Number(vid) / 1000) * 1000);
      streamUrl = 'https://sextape.viralxxxporn.com/contents/videos/' + band + '/' + vid + '/' + vid + '_720p.mp4';
    }

    // 时长和文件大小在详情页阶段就缓存好
    let durationMs = 0;
    try {
      const d = host.cacheGet('duration:' + vid);
      if (d) durationMs = Number(d) || 0;
    } catch (e) { durationMs = 0; }

    // 不包 HLS，直接给 MP4（get_file 地址会 302 到真实 CDN，播放器跟随即可）。
    // 普通 MP4 走 HTTP Range，拖到哪取哪，seek 是瞬间的。
    return {
      url: streamUrl,
      referer: page,
      quality: 0,
      durationMs: durationMs,
      credentials: {
        referer: page,
        origin: SITE,
        userAgent: UA
      }
    };
  }
};
