const life=require('../life-tool')
const share=require('../../utils/tool-share')
const id='waterCost'
Page(Object.assign({data:{amount:'',price:'',result:'请输入用水量和单价'},onLoad(){const d=life.load(id);if(d)this.setData(d)},setAmount(e){this.setData({amount:e.detail.value})},setPrice(e){this.setData({price:e.detail.value})},calc(){const amount=life.num(this.data.amount),price=life.num(this.data.price);if(!(amount>=0)||!(price>=0)){life.showInvalid();return}const result=`用水量：${amount} 吨\n总水费：${life.money(amount*price)} 元`;this.setData({result});life.save(id,{amount:this.data.amount,price:this.data.price,result})},clearRecent(){life.clear(id);this.setData({amount:'',price:'',result:'请输入用水量和单价'})}},share('水费计算','/pkg-calc/water-cost/water-cost')))
