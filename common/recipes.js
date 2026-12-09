export const RECIPES =
{
        breakfast: [
          {
            emoji: '🍳', name: '鸡蛋蔬菜卷', desc: '高蛋白营养均衡', calorie: 280, time: 10,
            highProtein: true, lowCarb: true, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['鸡蛋2个', '菠菜1把', '胡萝卜1根', '全麦卷饼1张'],
            steps: '1. 鸡蛋打散煎成蛋皮；2. 菠菜焯水切段；3. 胡萝卜切丝炒熟；4. 将食材卷入饼中即可。'
          },
          {
            emoji: '🥣', name: '燕麦粥', desc: '膳食纤维丰富', calorie: 250, time: 15,
            highProtein: false, lowCarb: false, lowFat: true, highFiber: true, quick: true, vegetarian: true,
            ingredients: ['燕麦50g', '牛奶200ml', '香蕉1根', '坚果少许'],
            steps: '1. 燕麦与牛奶混合；2. 小火煮5分钟至浓稠；3. 加入香蕉片和坚果。'
          },
          {
            emoji: '🥗', name: '蔬菜沙拉', desc: '清爽低卡轻盈', calorie: 180, time: 8,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: true, vegetarian: true,
            ingredients: ['生菜', '番茄', '黄瓜', '鸡胸肉50g', '橄榄油少许'],
            steps: '1. 蔬菜洗净切块；2. 鸡胸肉煮熟撕成丝；3. 加入橄榄油和沙拉酱拌匀。'
          },
          {
            emoji: '🍞', name: '全麦三明治', desc: '便捷营养早餐', calorie: 320, time: 12,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['全麦面包2片', '鸡蛋1个', '生菜', '番茄', '低脂奶酪'],
            steps: '1. 鸡蛋煎熟；2. 面包依次铺上生菜、番茄、鸡蛋、奶酪；3. 对角切开即可。'
          },
          {
            emoji: '🥚', name: '水煮蛋套餐', desc: '极简高蛋白', calorie: 200, time: 5,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: true, vegetarian: true,
            ingredients: ['鸡蛋2个', '圣女果5个', '黄瓜半根'],
            steps: '1. 鸡蛋水煮10分钟；2. 蔬菜洗净切块；3. 摆盘即可。'
          },
          {
            emoji: '🥞', name: '蛋白质煎饼', desc: '健身者最爱', calorie: 350, time: 15,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: false, vegetarian: true,
            ingredients: ['燕麦30g', '鸡蛋2个', '香蕉1根', '牛奶50ml'],
            steps: '1. 燕麦加水泡软；2. 加入鸡蛋和牛奶搅拌；3. 平底锅煎至两面金黄。'
          },
          {
            emoji: '🍳', name: '番茄炒蛋', desc: '经典家常菜', calorie: 260, time: 10,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: false, quick: true, vegetarian: true,
            ingredients: ['鸡蛋2个', '番茄2个', '葱花少许'],
            steps: '1. 鸡蛋打散炒熟盛出；2. 番茄切块炒出汁；3. 加入鸡蛋翻炒均匀。'
          }
        ],
        lunch: [
          {
            emoji: '🍚', name: '杂粮饭套餐', desc: '均衡营养午餐', calorie: 450, time: 30,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: false, vegetarian: false,
            ingredients: ['杂粮饭100g', '鸡胸肉100g', '西兰花', '胡萝卜'],
            steps: '1. 杂粮饭煮熟；2. 鸡胸肉切片煎熟；3. 蔬菜焯水；4. 搭配低脂沙拉酱。'
          },
          {
            emoji: '🥗', name: '鸡胸肉沙拉', desc: '高蛋白低卡午餐', calorie: 380, time: 20,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: false, vegetarian: false,
            ingredients: ['鸡胸肉150g', '混合生菜', '牛油果1/4个', '樱桃番茄'],
            steps: '1. 鸡胸肉水煮切块；2. 蔬菜洗净；3. 加入橄榄油和柠檬汁拌匀。'
          },
          {
            emoji: '🍜', name: '荞麦面', desc: '低GI主食', calorie: 420, time: 15,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['荞麦面100g', '鸡胸肉80g', '青菜', '菌菇'],
            steps: '1. 荞麦面煮熟过凉水；2. 鸡胸肉切片炒熟；3. 加入蔬菜和低盐汤料。'
          },
          {
            emoji: '🥘', name: '清蒸鱼套餐', desc: '低脂高蛋白', calorie: 400, time: 25,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: false, vegetarian: false,
            ingredients: ['鲈鱼1条', '姜丝', '葱', '杂粮饭100g', '清炒时蔬'],
            steps: '1. 鲈鱼处理干净，铺姜丝葱丝；2. 蒸10分钟；3. 淋上蒸鱼豉油。'
          },
          {
            emoji: '🥩', name: '牛肉蔬菜碗', desc: '补铁高蛋白', calorie: 480, time: 25,
            highProtein: true, lowCarb: true, lowFat: false, highFiber: true, quick: false, vegetarian: false,
            ingredients: ['瘦牛肉100g', '糙米饭80g', '西兰花', '胡萝卜', '紫甘蓝'],
            steps: '1. 牛肉切片煎熟；2. 糙米煮熟；3. 蔬菜焯水；4. 放入碗中拌匀。'
          },
          {
            emoji: '🍲', name: '番茄牛腩面', desc: '浓郁可口', calorie: 520, time: 35,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: false, quick: false, vegetarian: false,
            ingredients: ['牛肉100g', '番茄2个', '面条100g', '洋葱', '胡萝卜'],
            steps: '1. 牛肉切块焯水；2. 番茄切块炒出汁；3. 加入牛肉炖煮30分钟；4. 另煮面条组合。'
          }
        ],
        dinner: [
          {
            emoji: '🥦', name: '蔬菜豆腐煲', desc: '清淡低脂晚餐', calorie: 280, time: 20,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: false, vegetarian: true,
            ingredients: ['嫩豆腐200g', '西兰花', '香菇', '胡萝卜'],
            steps: '1. 豆腐切块；2. 蔬菜洗净切块；3. 一起放入锅中，加少量水和盐煮熟。'
          },
          {
            emoji: '🍲', name: '冬瓜排骨汤', desc: '清淡营养汤品', calorie: 320, time: 40,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: false, vegetarian: false,
            ingredients: ['排骨100g', '冬瓜200g', '姜片'],
            steps: '1. 排骨焯水去血沫；2. 加入姜片和水慢炖30分钟；3. 加入冬瓜再煮10分钟。'
          },
          {
            emoji: '🥚', name: '蒸蛋羹', desc: '易消化高蛋白', calorie: 220, time: 15,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: false, vegetarian: true,
            ingredients: ['鸡蛋2个', '温水150ml', '虾仁50g'],
            steps: '1. 鸡蛋打散，加入温水和盐；2. 过筛后蒸10分钟；3. 放上虾仁再蒸2分钟。'
          },
          {
            emoji: '🌮', name: '蔬菜鸡肉卷', desc: '便捷美味', calorie: 350, time: 15,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['全麦卷饼1张', '鸡胸肉80g', '生菜', '黄瓜', '酸奶酱'],
            steps: '1. 鸡胸肉炒熟切丝；2. 卷饼依次铺上食材；3. 卷起即可。'
          },
          {
            emoji: '🥑', name: '牛油果虾仁沙拉', desc: '健康轻食', calorie: 300, time: 12,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['虾仁100g', '牛油果1个', '混合生菜', '柠檬汁', '橄榄油'],
            steps: '1. 虾仁焯熟；2. 牛油果切片；3. 混合生菜铺底，摆上虾仁和牛油果；4. 淋上柠檬汁和橄榄油。'
          },
          {
            emoji: '🍃', name: '蒜蓉西兰花', desc: '简单快手菜', calorie: 180, time: 10,
            highProtein: false, lowCarb: true, lowFat: true, highFiber: true, quick: true, vegetarian: true,
            ingredients: ['西兰花1颗', '蒜末', '盐', '橄榄油'],
            steps: '1. 西兰花切小朵焯水；2. 锅中放油炒香蒜末；3. 加入西兰花翻炒均匀。'
          }
        ]
      };
