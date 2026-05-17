#include<iostream>
#include<string>
#include<vector>
#include<unordered_map>
#include<map>
#include <thread>
#include <chrono>
#include <cstdlib>
#include <ctime>
using namespace std;

struct Order{
  int OrderId;
  int Quantity;
  bool is_buy; 
  int Price;
};

struct Trade{
  int BuyerId;
  int SellerId;
  int MatchQuantity;
  int MatchPrice;
};



class Node{
public:
  Node* prev;
  Node* next;
  Order order;
  Node(Order value){
    prev = NULL;
    next = NULL;
    order = value;
  }
};

class list{ 
  public:
   Node* head;
   Node* tail; 
    list(){
       head = NULL;
       tail = NULL;
    }

    void add_node(Node* newNode){
    if(head == NULL && tail == NULL){
      head = newNode;
      tail = newNode;
      return;

    } 


    tail->next = newNode;
    newNode->prev = tail;
    tail = newNode;
    
    }

    void delete_node(Node* target){
      if(target->prev != NULL){
        target->prev->next = target->next;
      } 
      else{
        head = target->next; 
      }

      if(target->next != NULL){
       target->next->prev = target->prev; 
      }
      else{
        tail = target->prev;  
      }
      delete(target);

    }
    int quantity(){
      Node* temp = head;
      int count = 0;
      while(temp != NULL){
        count += temp->order.Quantity;
        temp = temp->next;
      }
      return count;
    }
};
class OrderBook{

  unordered_map<int,Node*> order_map;
  map<int,list,greater<int>> bids;
  map<int,list> asks;
  public:

  void print_order(){
    for(auto &it: bids){
      cout<<" Price -> "<<it.first<< " ";
      cout<< "Amount of Shares available-> "<<it.second.quantity()<<endl;
    }
    cout<<endl;
    for(auto &it: asks){
      cout<<" Price -> "<<it.first<< " ";
      cout<< "Amount of Shares available-> "<<it.second.quantity()<<endl;
    }
    cout<<endl;
  }
  
  void print_trade(Trade newTrade){
  cout << "🔥 TRADE EXECUTED: " << newTrade.MatchQuantity 
     << " shares @ $" << newTrade.MatchPrice 
     << " (Buyer: " << newTrade.BuyerId << ", Seller: " << newTrade.SellerId << ")\n";
  }



  void delete_order(int target){
    if(order_map.find(target) == order_map.end()) return;
    Node* order_to_delete = order_map[target];
    bool status = order_to_delete->order.is_buy;
    int order_price = order_to_delete->order.Price;
   if(status){
     bids[order_price].delete_node(order_to_delete);
     if(bids[order_price].head == NULL){
       bids.erase(order_price);
     }
   }
   else{ 
     asks[order_price].delete_node(order_to_delete);
     if(asks[order_price].head == NULL){
       asks.erase(order_price);
     }
   }
    order_map.erase(target);
  }





  void process_order(Order incoming){
    if(incoming.is_buy){

   while(incoming.Quantity > 0 && !asks.empty() && incoming.Price >= asks.begin()->first){
     int best_ask_price = asks.begin()->first;
     list& sellers = asks.begin()->second;
     Node* resting_sellers = sellers.head;

     int amount_placed = min(incoming.Quantity,resting_sellers->order.Quantity);
     // Putting the values of Trade to the trade struct   
    Trade newTrade;
    newTrade.MatchQuantity= amount_placed;
    newTrade.BuyerId = incoming.OrderId;
      newTrade.SellerId = resting_sellers->order.OrderId;
    newTrade.MatchPrice = best_ask_price;

    print_trade(newTrade);

     incoming.Quantity -= amount_placed;
     resting_sellers->order.Quantity -= amount_placed;

     int currQuantity = resting_sellers->order.Quantity;

     if(currQuantity == 0){
       
       order_map.erase(resting_sellers->order.OrderId);

       sellers.delete_node(resting_sellers);
       if(sellers.head == NULL){
         asks.erase(best_ask_price);
       }
     }
  
    

   } 
   if(incoming.Quantity > 0){
     Node* newNode = new Node(incoming);
     bids[incoming.Price].add_node(newNode);
     order_map[incoming.OrderId] = newNode;
   }

  }
    else{
      
      while(incoming.Quantity > 0 && !bids.empty() && incoming.Price <= bids.begin()->first){
        int best_buy_price = bids.begin()->first;

        list& buyers = bids.begin()->second;

        Node* resting_buyers = buyers.head;
        
        int amount_placed = min(incoming.Quantity,resting_buyers->order.Quantity);
// Putting the values of Trade to the trade struct   
    Trade newTrade;
    newTrade.MatchQuantity= amount_placed;
    newTrade.SellerId = incoming.OrderId;
      newTrade.BuyerId = resting_buyers->order.OrderId;
    newTrade.MatchPrice = best_buy_price;

    print_trade(newTrade);


        incoming.Quantity -= amount_placed;

        resting_buyers->order.Quantity -= amount_placed;

        int resting_quantity = resting_buyers->order.Quantity; 
        
        if(resting_quantity == 0){
          buyers.delete_node(resting_buyers);
          order_map.erase(resting_buyers->order.OrderId);
          if(buyers.head == NULL){
            bids.erase(best_buy_price);
          }
        }

      }
      if(incoming.Quantity > 0){
        Node* newNode = new Node(incoming);
        asks[incoming.Price].add_node(newNode);
        order_map[incoming.OrderId] = newNode;
      }
    
      
    }
  } 
};
int main() {
    srand(time(0)); // Seed the random number generator
    OrderBook book;
    
    cout << "🚀 STARTING 200-TRADE MARKET SIMULATION 🚀\n" << endl;
    
    // Give the user a second to get ready
    std::this_thread::sleep_for(std::chrono::seconds(2));
    
    for (int i = 1; i <= 200; i++) {
        Order random_order;
        random_order.OrderId = i;
        random_order.Quantity = (rand() % 100) + 1;       // Random quantity: 1 to 100 shares
        random_order.is_buy = rand() % 2;                 // Random side: 0 (Sell) or 1 (Buy)
        random_order.Price = (rand() % 11) + 95;          // Random price: $95 to $105
        
        // Broadcast the incoming order to the tape
        string side = random_order.is_buy ? "BUY " : "SELL";
        cout << "--------------------------------------------------\n";
        cout << "📩 INCOMING " << side << " ORDER: " << random_order.Quantity 
             << " shares @ $" << random_order.Price << " (ID: " << random_order.OrderId << ")\n";
        
        // Pass it to your engine!
        book.process_order(random_order);
        
        // Print a snapshot of the market every 20 trades
        if (i % 20 == 0) {
            cout << "\n📊 --- CURRENT ORDER BOOK SNAPSHOT --- 📊\n";
            book.print_order();
            cout << "--------------------------------------------------\n";
            std::this_thread::sleep_for(std::chrono::seconds(1)); // Pause longer to read the book
        }
        
        // Slow down the terminal by 150 milliseconds so it looks like a live market tape
        std::this_thread::sleep_for(std::chrono::milliseconds(150));
    }
    
    cout << "\n🏁 MARKET CLOSED. FINAL BOOK: 🏁\n";
    book.print_order();

    return 0;
}
